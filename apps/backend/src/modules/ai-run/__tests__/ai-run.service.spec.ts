import { AiSetting } from '../../ai-setting/ai-setting.model';
import * as AiSettingRepository from '../../ai-setting/ai-setting.repository';
import * as AiRunRepository from '../ai-run.repository';
import * as AiRunServices from '../ai-run.service';

jest.mock('../ai-run.repository');
jest.mock('../../ai-setting/ai-setting.repository');
jest.mock('../../ai-setting/ai-setting.service');
jest.mock('../../ai-audit-log/ai-audit-log.service');

const repository = jest.mocked(AiRunRepository);
const settings = jest.mocked(AiSettingRepository.findSettings);

const actor = { _id: '64b000000000000000000001', role: 'admin' as const };
const id = '64b000000000000000000009';

beforeEach(() => {
  settings.mockResolvedValue(new AiSetting({ key: 'global', enabled: true }));
  repository.countManualSince.mockResolvedValue(0);
  repository.create.mockResolvedValue({ id } as never);
  repository.findDetail.mockResolvedValue({ _id: id } as never);
});

describe('startRun', () => {
  it('queues a run with a key of its own', async () => {
    await AiRunServices.startRun(actor);

    const run = repository.create.mock.calls[0][0];
    expect(run).toMatchObject({
      slot_key: `manual:${run._id}`,
      trigger: 'manual',
      triggered_by: actor._id,
    });
    expect(run.day_key).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('refuses while the feature is off', async () => {
    settings.mockResolvedValue(new AiSetting({ key: 'global' }));
    await expect(AiRunServices.startRun(actor)).rejects.toMatchObject({
      status: 409,
    });
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('refuses more runs an hour than the settings allow', async () => {
    repository.countManualSince.mockResolvedValue(4);
    await expect(AiRunServices.startRun(actor)).rejects.toMatchObject({
      status: 429,
    });
  });
});

describe('cancelRun', () => {
  it('closes a queued run at once', async () => {
    repository.cancelQueued.mockResolvedValue({ id } as never);
    await AiRunServices.cancelRun(actor, id);
    expect(repository.requestCancel).not.toHaveBeenCalled();
  });

  it('asks the worker to stop a running one', async () => {
    repository.cancelQueued.mockResolvedValue(null);
    repository.requestCancel.mockResolvedValue({ id } as never);
    await AiRunServices.cancelRun(actor, id);
    expect(repository.requestCancel).toHaveBeenCalledWith(id, actor._id);
  });

  it('refuses for a run that has ended, and for one that never was', async () => {
    repository.cancelQueued.mockResolvedValue(null);
    repository.requestCancel.mockResolvedValue(null);
    await expect(AiRunServices.cancelRun(actor, id)).rejects.toMatchObject({
      status: 409,
    });

    repository.findDetail.mockResolvedValue(null);
    await expect(AiRunServices.cancelRun(actor, id)).rejects.toMatchObject({
      status: 404,
    });
  });
});
