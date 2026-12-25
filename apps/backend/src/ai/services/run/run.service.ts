import { TAiSettings } from '../../domain/ai.type';
import { TNotifier } from '../../ports/notifier.port';
import { TAiEndStatus, TRunStore } from '../../ports/run-store.port';
import { TSettingStore } from '../../ports/setting-store.port';

const RUNS_URL = '/admin/ai-automation/runs';

export type TAiGate = 'go' | 'pause' | 'stop';

// The only place that ends a run this worker is working on.
export const createRunService = ({
  runs,
  settings,
  notifier,
}: {
  runs: TRunStore;
  settings: TSettingStore;
  notifier: TNotifier;
}) => {
  const close = async (id: string, status: TAiEndStatus, error?: string) => {
    const { slot_key } = await runs.find(id);
    if (!(await runs.close(id, status, error))) return;
    await runs.log(
      id,
      status === 'failed' ? 'error' : 'info',
      error ? `Run ${status}: ${error}` : `Run ${status}`,
    );
    if (status === 'failed') {
      await notifier.alert({
        title: 'An AI run failed',
        message: `${slot_key}: ${error}`,
        url: `${RUNS_URL}/${id}`,
      });
    }
  };

  // Read again between two items: these switches work while a run is going on.
  const gate = async (id: string): Promise<TAiGate> => {
    const [current, run] = await Promise.all([settings.read(), runs.find(id)]);
    if (!current.enabled || run.cancel_requested_at) return 'stop';
    return current.collector.enabled ? 'go' : 'pause';
  };

  return {
    close,
    gate,

    // The run keeps a copy of the settings, so an edit meanwhile does not mix two sets of rules.
    async prepare(id: string, graph_version: number) {
      const copy: TAiSettings = await settings.read();
      await runs.prepare(id, { settings: copy, graph_version });
    },

    async finish(id: string) {
      if ((await gate(id)) === 'stop') return await close(id, 'cancelled');
      const { sources } = await runs.find(id);
      const failed = sources.filter((source) => source.status === 'failed');
      if (!failed.length) return await close(id, 'completed');
      if (failed.length < sources.length) return await close(id, 'partial');
      return await close(id, 'failed', 'No source could be read');
    },
  };
};

export type TRunService = ReturnType<typeof createRunService>;
