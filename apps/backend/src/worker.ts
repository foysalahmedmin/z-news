/* eslint-disable no-console */
import { writeFileSync } from 'fs';
import mongoose from 'mongoose';
import os from 'os';
import path from 'path';
import { createWorker } from './ai/bootstrap';
import { disconnectDB, initializeDB } from './config/db';
import {
  cacheClient,
  initializeRedis,
  pubClient,
  subClient,
} from './config/redis';

// The AI worker: a process of its own beside the API, without an HTTP server.

// The container's healthcheck looks at the age of this file.
const HEARTBEAT_FILE = path.join(os.tmpdir(), 'ai-worker-heartbeat');
const SHUTDOWN_LIMIT_MS = 30 * 1000;

// Run data stays here: LangGraph would send it to LangSmith if one of these were set.
process.env.LANGSMITH_TRACING = 'false';
process.env.LANGCHAIN_TRACING_V2 = 'false';

const main = async () => {
  await initializeDB();
  // The unique indexes are what keeps two workers from running the same slot.
  await Promise.all(
    Object.values(mongoose.models)
      .filter(({ modelName }) => modelName.startsWith('Ai'))
      .map((model) => model.init()),
  );
  try {
    await initializeRedis();
  } catch (error) {
    console.warn('⚠️ Redis setup failed', error);
  }

  const worker = await createWorker(() => writeFileSync(HEARTBEAT_FILE, ''));

  let stopping = false;
  const shutdown = async (reason: string, code = 0) => {
    if (stopping) return;
    stopping = true;
    console.log(`🛑 AI worker is stopping: ${reason}`);
    setTimeout(() => {
      console.error('⏱ AI worker did not stop in time');
      process.exit(1);
    }, SHUTDOWN_LIMIT_MS).unref();
    await worker.shutdown();
    await Promise.all(
      [cacheClient, pubClient, subClient].map(
        (client) => client.isOpen && client.quit(),
      ),
    );
    await disconnectDB();
    process.exit(code);
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('uncaughtException', (error) => {
    console.error('❌ Uncaught exception:', error);
    shutdown('uncaught exception', 1);
  });
  process.on('unhandledRejection', (error) => {
    console.error('❌ Unhandled rejection:', error);
    shutdown('unhandled rejection', 1);
  });

  worker.start();
  console.log(`🤖 AI worker is running - PID: ${process.pid}`);
};

main().catch((error) => {
  console.error('❌ AI worker could not start:', error);
  process.exit(1);
});
