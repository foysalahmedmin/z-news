import { MemorySaver } from '@langchain/langgraph';
import {
  buildRunGraph,
  createRunGraphRunner,
  GRAPH_VERSION,
} from '../graph/run.graph';
import { createRunService } from '../services/run/run.service';
import { TAiSettings } from '../domain/ai.type';
import { TAiRunRecord } from '../ports/run-store.port';
import { createFakeRuns, settingsWith } from './fakes';

const setup = (run: Partial<TAiRunRecord> = {}) => {
  const { record, store: runs } = createFakeRuns({
    settings: undefined,
    ...run,
  });
  const read = jest.fn(async (): Promise<TAiSettings> => settingsWith());
  const alert = jest.fn().mockResolvedValue(undefined);
  const runService = createRunService({
    runs,
    settings: { read, beat: jest.fn(), setLastTick: jest.fn() },
    notifier: { alert },
  });
  const collect = jest.fn(
    async (_id: string, _signal: AbortSignal): Promise<void> => undefined,
  );
  const saver = new MemorySaver();
  const execute = createRunGraphRunner(
    buildRunGraph({ runs, runService, collectionService: { collect } }, saver),
    saver,
  );
  const controller = new AbortController();
  return {
    record,
    runs,
    read,
    alert,
    collect,
    controller,
    execute: () => execute(record, controller.signal),
  };
};

const result = (source: string, status: 'ok' | 'failed') => ({
  source,
  name: source,
  status,
  found: 0,
  added: 0,
  partial: 0,
  duplicates: 0,
  failed: 0,
  duration_ms: 0,
});

describe('run graph', () => {
  it('goes through all steps with a copy of the settings', async () => {
    const t = setup();
    await t.execute();

    expect(t.runs.setStage.mock.calls.map(([, stage]) => stage)).toEqual([
      'prepare',
      'collect',
      'finalize',
    ]);
    expect(t.record.settings).toEqual(settingsWith());
    expect(t.record.graph_version).toBe(GRAPH_VERSION);
    expect(t.record.status).toBe('completed');
  });

  it('goes on with the step that was cut off', async () => {
    const t = setup();
    t.collect.mockRejectedValueOnce(new Error('crash'));
    await expect(t.execute()).rejects.toThrow('crash');
    expect(t.record.status).toBe('running');

    await t.execute();

    expect(t.runs.prepare).toHaveBeenCalledTimes(1);
    expect(t.collect).toHaveBeenCalledTimes(2);
    expect(t.record.status).toBe('completed');
  });

  it('hands the stop signal to the step', async () => {
    const t = setup();
    t.collect.mockImplementation(
      (_id, signal) =>
        new Promise((_resolve, reject) =>
          signal.addEventListener('abort', () => reject(signal.reason)),
        ),
    );
    const execution = t.execute();
    setTimeout(() => t.controller.abort(new Error('shutdown')), 20);

    await expect(execution).rejects.toThrow();
    expect(t.collect.mock.calls[0][1].aborted).toBe(true);
    expect(t.record.status).toBe('running');
  });

  it.each([
    [['ok', 'ok'], 'completed', 0],
    [['ok', 'failed'], 'partial', 0],
    [['failed', 'failed'], 'failed', 1],
  ] as const)('%j ends as %s', async (sources, status, alerts) => {
    const t = setup({
      sources: sources.map((state, i) => result(String(i), state)),
    });
    await t.execute();
    expect(t.record.status).toBe(status);
    expect(t.alert).toHaveBeenCalledTimes(alerts);
  });

  it('ends as cancelled when it was cancelled or switched off meanwhile', async () => {
    const cancelled = setup({ cancel_requested_at: new Date() });
    await cancelled.execute();
    expect(cancelled.record.status).toBe('cancelled');

    const off = setup();
    off.read.mockResolvedValue(settingsWith({ enabled: false }));
    await off.execute();
    expect(off.record.status).toBe('cancelled');
  });
});
