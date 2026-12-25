import { TAiRunRecord } from '../ports/run-store.port';
import { createScheduler } from '../scheduler/scheduler';
import { createFakeRuns, settingsWith } from './fakes';

// 12:00 in Dhaka.
const NOON = new Date('2026-11-16T06:00:00Z');
const at = (minutes: number) => new Date(NOON.getTime() + minutes * 60_000);

const aborted = (signal: AbortSignal) =>
  new Promise<never>((_resolve, reject) =>
    signal.addEventListener('abort', () => reject(signal.reason)),
  );

const setup = (last_tick: Date | null = at(-1)) => {
  const { record, store: runs } = createFakeRuns();
  const settings = {
    read: jest.fn().mockResolvedValue(settingsWith()),
    beat: jest.fn().mockResolvedValue(last_tick),
    setLastTick: jest.fn().mockResolvedValue(undefined),
  };
  const commands = {
    claim: jest.fn().mockResolvedValue(null),
    finish: jest.fn().mockResolvedValue(undefined),
    expire: jest.fn().mockResolvedValue(undefined),
  };
  const deps = {
    runs,
    settings,
    commands,
    notifier: { alert: jest.fn().mockResolvedValue(undefined) },
    graph_version: 1,
    executeRun: jest.fn((_run: TAiRunRecord, signal: AbortSignal) =>
      aborted(signal),
    ),
    closeRun: jest.fn().mockResolvedValue(undefined),
    testSource: jest.fn().mockResolvedValue({ found: 0 }),
  };
  return { ...deps, record, scheduler: createScheduler(deps) };
};

const flush = () => new Promise((resolve) => setImmediate(resolve));

describe('slots', () => {
  it('queues the slot that has just come', async () => {
    const t = setup();
    await t.scheduler.tick(at(0));

    expect(t.runs.openSlot).toHaveBeenCalledTimes(1);
    expect(t.runs.openSlot).toHaveBeenCalledWith(
      expect.objectContaining({ slot_key: '2026-11-16T12:00@Asia/Dhaka' }),
      'queued',
    );
    expect(t.settings.setLastTick).toHaveBeenCalledWith(at(0));
    expect(t.notifier.alert).not.toHaveBeenCalled();
  });

  it('runs only the newest slot after an outage and reports the others once', async () => {
    const t = setup(at(-20 * 60));
    await t.scheduler.tick(at(10));

    expect(
      t.runs.openSlot.mock.calls.map(([slot, status]) => [slot.time, status]),
    ).toEqual([
      ['00:00', 'missed'],
      ['12:00', 'queued'],
    ]);
    expect(t.notifier.alert).toHaveBeenCalledTimes(1);
  });

  it('runs nothing when even the newest slot is too late', async () => {
    const t = setup(at(-1));
    await t.scheduler.tick(at(31));
    expect(t.runs.openSlot).toHaveBeenCalledWith(expect.anything(), 'missed');
  });

  it('stays silent when another worker has recorded the missed slot', async () => {
    const t = setup(at(-1));
    t.runs.openSlot.mockResolvedValue(false);
    await t.scheduler.tick(at(31));
    expect(t.notifier.alert).not.toHaveBeenCalled();
  });

  it('starts from now on the very first tick', async () => {
    const t = setup(null);
    await t.scheduler.tick(at(5));
    expect(t.runs.openSlot).not.toHaveBeenCalled();
  });
});

describe('a run', () => {
  const running = async (run: Partial<TAiRunRecord> = {}) => {
    const t = setup();
    t.runs.claim.mockResolvedValueOnce({ ...t.record, ...run });
    await t.scheduler.tick(at(0));
    return t;
  };

  it('is worked on while ticks go on, one at a time', async () => {
    const t = await running();
    await t.scheduler.tick(at(1));

    expect(t.executeRun).toHaveBeenCalledTimes(1);
    expect(t.runs.claim).toHaveBeenCalledTimes(1);
    expect(t.runs.renew).toHaveBeenCalledWith('run', at(3));
  });

  it('is closed as failed when the graph throws', async () => {
    const t = setup();
    t.runs.claim.mockResolvedValueOnce(t.record);
    t.executeRun.mockRejectedValueOnce(new Error('boom'));
    await t.scheduler.tick(at(0));
    await flush();

    expect(t.closeRun).toHaveBeenCalledWith('run', 'failed', 'boom');
    await t.scheduler.tick(at(1));
    expect(t.runs.claim).toHaveBeenCalledTimes(2);
  });

  it('is left alone once another worker holds it', async () => {
    const t = await running();
    t.runs.renew.mockResolvedValue(false);
    await t.scheduler.tick(at(1));
    await flush();

    expect(t.executeRun.mock.calls[0][1].aborted).toBe(true);
    expect(t.closeRun).not.toHaveBeenCalled();
    expect(t.runs.release).not.toHaveBeenCalled();
  });

  it('ends when the lease could not be renewed, even without a database', async () => {
    const t = await running();
    t.settings.beat.mockRejectedValue(new Error('no database'));
    await expect(t.scheduler.tick(at(1))).rejects.toThrow('no database');
    expect(t.executeRun.mock.calls[0][1].aborted).toBe(false);
    await expect(t.scheduler.tick(at(3))).rejects.toThrow('no database');
    expect(t.executeRun.mock.calls[0][1].aborted).toBe(true);
  });

  it('is given back on shutdown', async () => {
    const t = await running();
    await t.scheduler.shutdown();
    expect(t.runs.release).toHaveBeenCalledWith('run');
    expect(t.closeRun).not.toHaveBeenCalled();
  });

  it('is not resumed for ever, nor with another graph', async () => {
    const often = await running({ resumes: 4 });
    await flush();
    expect(often.closeRun).toHaveBeenCalledWith(
      'run',
      'failed',
      expect.stringContaining('stopped 4 times'),
    );

    const old = await running({ resumes: 1, graph_version: 7 });
    await flush();
    expect(old.executeRun).not.toHaveBeenCalled();
    expect(old.closeRun).toHaveBeenCalledWith(
      'run',
      'failed',
      'graph-version-mismatch',
    );
  });

  it('is broken off by an emergency stop, but not by the plain switch', async () => {
    const t = await running();
    t.settings.read.mockResolvedValue(settingsWith({ enabled: false }));
    await t.scheduler.tick(at(1));
    expect(t.executeRun.mock.calls[0][1].aborted).toBe(false);

    t.settings.read.mockResolvedValue(
      settingsWith({ enabled: false, stop_requested_at: at(1) }),
    );
    await t.scheduler.tick(at(2));
    await flush();
    expect(t.closeRun).toHaveBeenCalledWith(
      'run',
      'cancelled',
      'Emergency stop',
    );
    expect(t.commands.expire).toHaveBeenCalledWith(at(1));
  });
});

describe('while the feature is off', () => {
  it('starts nothing, closes what waits and lets time pass', async () => {
    const t = setup();
    t.settings.read.mockResolvedValue(settingsWith({ enabled: false }));
    await t.scheduler.tick(at(0));

    expect(t.runs.openSlot).not.toHaveBeenCalled();
    expect(t.runs.claim).not.toHaveBeenCalled();
    expect(t.runs.skipQueued).toHaveBeenCalled();
    expect(t.runs.cancelAbandoned).toHaveBeenCalledWith(at(0));
    expect(t.settings.setLastTick).toHaveBeenCalledWith(at(0));
  });

  it('still answers test fetches', async () => {
    const t = setup();
    t.settings.read.mockResolvedValue(settingsWith({ enabled: false }));
    t.commands.claim.mockResolvedValueOnce({ id: 'c1', payload: {} });
    await t.scheduler.tick(at(0));
    await flush();
    expect(t.commands.finish).toHaveBeenCalledWith('c1', {
      result: { found: 0 },
    });
  });
});

describe('a test fetch', () => {
  it('reports what went wrong', async () => {
    const t = setup();
    t.commands.claim.mockResolvedValueOnce({ id: 'c1', payload: {} });
    t.testSource.mockRejectedValueOnce(new Error('robots.txt'));
    await t.scheduler.tick(at(0));
    await flush();
    expect(t.commands.finish).toHaveBeenCalledWith('c1', {
      error: 'robots.txt',
    });
  });

  it('expires when no worker took it for ten minutes', async () => {
    const t = setup();
    await t.scheduler.tick(at(0));
    expect(t.commands.expire).toHaveBeenCalledWith(at(-10));
  });
});
