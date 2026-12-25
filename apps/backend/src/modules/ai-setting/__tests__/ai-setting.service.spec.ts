import { AiSetting } from '../ai-setting.model';
import * as AiSettingRepository from '../ai-setting.repository';
import * as AiSettingServices from '../ai-setting.service';
import * as AiAuditLogServices from '../../ai-audit-log/ai-audit-log.service';

jest.mock('../ai-setting.repository');
jest.mock('../../ai-audit-log/ai-audit-log.service');

const repository = jest.mocked(AiSettingRepository);
const audit = jest.mocked(AiAuditLogServices.recordAudit);

const actor = { _id: '64b000000000000000000001', role: 'admin' as const };

const stored = (fields: Record<string, unknown> = {}) =>
  repository.findSettings.mockResolvedValue(
    new AiSetting({ key: 'global', ...fields }),
  );

beforeEach(() => {
  stored();
  repository.findWorkerState.mockResolvedValue(null);
  repository.updateSettings.mockResolvedValue(new AiSetting({ key: 'global' }));
});

describe('getSetting', () => {
  it('starts switched off with two runs a day and no worker', async () => {
    const setting = await AiSettingServices.getSetting();

    expect(setting.enabled).toBe(false);
    expect(setting.schedule.times).toEqual(['00:00', '12:00']);
    expect(setting.next_runs).toEqual([]);
    expect(setting.worker.is_online).toBe(false);
  });

  it('shows the next runs and a worker with a fresh heartbeat', async () => {
    stored({ enabled: true });
    repository.findWorkerState.mockResolvedValue({
      key: 'worker',
      heartbeat_at: new Date(Date.now() - 5000),
    });

    const setting = await AiSettingServices.getSetting();

    expect(setting.next_runs).toHaveLength(5);
    expect(setting.worker.is_online).toBe(true);
  });
});

describe('updateSetting', () => {
  it('saves only what was sent and records the change', async () => {
    await AiSettingServices.updateSetting(actor, {
      schedule: { times: ['08:00', '20:00'] },
      reason: 'new shifts',
    });

    expect(repository.updateSettings).toHaveBeenCalledWith(
      { 'schedule.times': ['08:00', '20:00'], updated_by: actor._id },
      1,
    );
    expect(audit).toHaveBeenCalledWith(
      actor,
      expect.objectContaining({
        action: 'ai-setting.update',
        reason: 'new shifts',
        changes: [
          {
            field: 'schedule.times',
            before: ['00:00', '12:00'],
            after: ['08:00', '20:00'],
          },
        ],
      }),
    );
  });

  it('switching on forgets the stop and the times that passed meanwhile', async () => {
    await AiSettingServices.updateSetting(actor, { enabled: true });

    expect(repository.updateWorkerState).toHaveBeenCalledWith({
      last_tick_at: expect.any(Date),
    });
    expect(repository.updateSettings).toHaveBeenCalledWith(
      expect.objectContaining({ enabled: true, stop_requested_at: null }),
      1,
    );
  });

  it('does nothing when nothing changed', async () => {
    await AiSettingServices.updateSetting(actor, { enabled: false });

    expect(repository.updateSettings).not.toHaveBeenCalled();
    expect(audit).not.toHaveBeenCalled();
  });

  it.each([
    [{ times: ['08:00', '08:30'] }, /60 minutes apart/],
    [{ times: ['23:45', '00:15'] }, /60 minutes apart/],
    [{ grace_minutes: 60 }, /grace time/],
  ])('refuses the schedule %j', async (schedule, message) => {
    await expect(
      AiSettingServices.updateSetting(actor, { schedule }),
    ).rejects.toThrow(message);
    expect(repository.updateSettings).not.toHaveBeenCalled();
  });

  it('refuses to overwrite a change someone else made meanwhile', async () => {
    repository.updateSettings.mockResolvedValue(null);

    await expect(
      AiSettingServices.updateSetting(actor, { enabled: true }),
    ).rejects.toMatchObject({ status: 409 });
    expect(audit).not.toHaveBeenCalled();
  });
});

describe('emergencyStop', () => {
  it('switches off, whatever the version, and marks the moment', async () => {
    await AiSettingServices.emergencyStop(actor, 'wrong outlet');

    expect(repository.updateSettings).toHaveBeenCalledWith({
      enabled: false,
      stop_requested_at: expect.any(Date),
      updated_by: actor._id,
    });
    expect(audit).toHaveBeenCalledWith(
      actor,
      expect.objectContaining({
        action: 'ai-setting.stop',
        reason: 'wrong outlet',
      }),
    );
  });
});
