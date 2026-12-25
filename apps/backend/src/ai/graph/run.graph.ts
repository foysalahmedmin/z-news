import {
  BaseCheckpointSaver,
  END,
  LangGraphRunnableConfig,
  START,
  StateGraph,
} from '@langchain/langgraph';
import { TRunStore } from '../ports/run-store.port';
import { TCollectionService } from '../services/collector/collection.service';
import { TRunService } from '../services/run/run.service';
import { RunState } from './run.state';

// Goes up whenever nodes or edges change: a run started with another graph is not resumed.
export const GRAPH_VERSION = 1;

type TState = typeof RunState.State;

export const buildRunGraph = (
  {
    runs,
    runService,
    collectionService,
  }: {
    runs: TRunStore;
    runService: TRunService;
    collectionService: TCollectionService;
  },
  checkpointer: BaseCheckpointSaver,
) => {
  // Shows on the run which step is going on and how long each took.
  const node =
    (
      name: string,
      work: (run_id: string, signal: AbortSignal) => Promise<void>,
    ) =>
    async ({ run_id }: TState, config: LangGraphRunnableConfig) => {
      const started = Date.now();
      await runs.setStage(run_id, name);
      await runs.log(run_id, 'info', `${name} started`);
      await work(run_id, config.signal!);
      const seconds = Math.round((Date.now() - started) / 1000);
      await runs.log(run_id, 'info', `${name} finished in ${seconds} s`);
      return {};
    };

  return new StateGraph(RunState)
    .addNode(
      'prepare',
      node('prepare', (id) => runService.prepare(id, GRAPH_VERSION)),
    )
    .addNode(
      'collect',
      node('collect', (id, signal) => collectionService.collect(id, signal)),
    )
    .addNode(
      'finalize',
      node('finalize', (id) => runService.finish(id)),
    )
    .addEdge(START, 'prepare')
    .addEdge('prepare', 'collect')
    .addEdge('collect', 'finalize')
    .addEdge('finalize', END)
    .compile({ checkpointer });
};

export type TRunGraph = ReturnType<typeof buildRunGraph>;

// Starts the run, or goes on after the last step that was finished.
export const createRunGraphRunner =
  (graph: TRunGraph, checkpointer: BaseCheckpointSaver) =>
  async (
    run: { id: string; slot_key: string },
    signal: AbortSignal,
  ): Promise<void> => {
    const config = { configurable: { thread_id: `run:${run.slot_key}` } };
    const saved = await checkpointer.getTuple(config);
    await graph.invoke(saved ? null : { run_id: run.id }, {
      ...config,
      signal,
      durability: 'sync',
    });
  };

export type TRunGraphRunner = ReturnType<typeof createRunGraphRunner>;
