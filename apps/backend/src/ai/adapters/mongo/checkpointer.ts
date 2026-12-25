import { MongoDBSaver } from '@langchain/langgraph-checkpoint-mongodb';
import { MongoClient } from 'mongodb';

const KEPT_SECONDS = 30 * 24 * 60 * 60;

// Has a small connection pool of its own, because Mongoose brings another version of the
// MongoDB driver.
export const createCheckpointer = async (uri: string) => {
  const client = new MongoClient(uri, { maxPoolSize: 5 });
  const saver = new MongoDBSaver({
    client,
    checkpointCollectionName: 'ai_graph_checkpoints',
    checkpointWritesCollectionName: 'ai_graph_checkpoint_writes',
    ttl: KEPT_SECONDS,
  });
  const errors = await saver.setup();
  if (errors.length) throw errors[0];
  return { saver, close: () => client.close() };
};
