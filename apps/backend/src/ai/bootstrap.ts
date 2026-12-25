/* eslint-disable no-console */
import { randomUUID } from 'crypto';
import os from 'os';
import config from '../config/env';
import { createPoliteClient } from './adapters/http/polite-client';
import { createHttpSourceFetcher } from './adapters/http/http-source-fetcher.adapter';
import { createArticleStore } from './adapters/mongo/article-store.adapter';
import { createCheckpointer } from './adapters/mongo/checkpointer';
import { createCommandQueue } from './adapters/mongo/command-queue.adapter';
import { createRunStore } from './adapters/mongo/run-store.adapter';
import { createSettingStore } from './adapters/mongo/setting-store.adapter';
import { createSourceStore } from './adapters/mongo/source-store.adapter';
import { createNotifier } from './adapters/notification-module/notifier.adapter';
import {
  buildRunGraph,
  createRunGraphRunner,
  GRAPH_VERSION,
} from './graph/run.graph';
import { createScheduler } from './scheduler/scheduler';
import { createCollectionService } from './services/collector/collection.service';
import { createSourceTestService } from './services/collector/source-test.service';
import { createRunService } from './services/run/run.service';

// Puts the worker together: the only place that knows which adapter stands behind a port.
export const createWorker = async (onTick?: () => void) => {
  const owner = randomUUID();
  const { scraper_user_agent, scraper_contact_url } = config;
  if (!scraper_contact_url) {
    console.warn('⚠️ SCRAPER_CONTACT_URL is not set: outlets cannot reach us');
  }
  const client = createPoliteClient({
    user_agent: scraper_contact_url
      ? `${scraper_user_agent} (+${scraper_contact_url})`
      : scraper_user_agent,
  });
  const { saver, close } = await createCheckpointer(config.database_url);

  const fetcher = createHttpSourceFetcher(client);
  const runs = createRunStore(owner);
  const settings = createSettingStore(`${os.hostname()}:${process.pid}`);
  const notifier = createNotifier();
  const runService = createRunService({ runs, settings, notifier });
  const collectionService = createCollectionService({
    fetcher,
    sources: createSourceStore(),
    articles: createArticleStore(),
    runs,
    notifier,
    gate: runService.gate,
  });

  const scheduler = createScheduler({
    runs,
    settings,
    commands: createCommandQueue(owner),
    notifier,
    graph_version: GRAPH_VERSION,
    executeRun: createRunGraphRunner(
      buildRunGraph({ runs, runService, collectionService }, saver),
      saver,
    ),
    closeRun: runService.close,
    testSource: createSourceTestService({ fetcher }),
    onTick,
  });

  return {
    start: scheduler.start,
    async shutdown() {
      await scheduler.shutdown();
      await client.close();
      await close();
    },
  };
};
