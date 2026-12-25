import { Annotation } from '@langchain/langgraph';

// Ids and small values only; everything else stays in MongoDB, so checkpoints stay small.
export const RunState = Annotation.Root({
  run_id: Annotation<string>(),
});
