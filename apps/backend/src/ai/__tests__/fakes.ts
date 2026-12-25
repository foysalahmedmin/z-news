import {
  TAiExtractedArticle,
  TAiNewArticle,
  TAiSettings,
  TAiSource,
} from '../domain/ai.type';
import { TArticleStore } from '../ports/article-store.port';
import { TAiRunRecord, TRunStore } from '../ports/run-store.port';
import { TSourceFetcher } from '../ports/source-fetcher.port';

// In-memory stand-ins for the ports.

export const settingsWith = (
  fields: Partial<TAiSettings> = {},
): TAiSettings => ({
  version: 1,
  enabled: true,
  stop_requested_at: null,
  schedule: {
    timezone: 'Asia/Dhaka',
    times: ['00:00', '12:00'],
    grace_minutes: 30,
    min_gap_minutes: 60,
  },
  collector: {
    enabled: true,
    window_hours: 24,
    max_parallel_hosts: 2,
    min_request_gap_ms: 1000,
  },
  limits: { run_now_per_hour: 4 },
  ...fields,
});

export const sourceWith = (
  id: string,
  fields: Partial<TAiSource> = {},
): TAiSource => ({
  id,
  name: `Outlet ${id}`,
  homepage_url: `https://${id}.com`,
  feed_urls: [`https://${id}.com/rss`],
  sitemap_urls: [],
  listing_urls: [],
  allowed_hosts: [`${id}.com`],
  live_url_patterns: [],
  priority: 3,
  schedule_slots: [],
  max_items_per_run: 20,
  max_items_per_day: null,
  health: { status: 'ok', consecutive_failures: 0, consecutive_denials: 0 },
  feed_state: [],
  ...fields,
});

export const articleAt = (
  url: string,
  fields: Partial<TAiExtractedArticle> = {},
): TAiExtractedArticle => ({
  url,
  canonical_url: url,
  title: 'A title',
  lede: 'A lede',
  body_text: 'A text',
  word_count: 200,
  language: 'en',
  content_kind: 'article',
  content_status: 'full',
  extraction_method: 'readability',
  ...fields,
});

export const createFakeRuns = (run: Partial<TAiRunRecord> = {}) => {
  const record: TAiRunRecord = {
    id: 'run',
    slot_key: '2026-11-16T12:00@Asia/Dhaka',
    day_key: '2026-11-16',
    slot_time: '12:00',
    status: 'running',
    settings: settingsWith(),
    resumes: 0,
    sources: [],
    ...run,
  };
  const store: jest.Mocked<TRunStore> = {
    openSlot: jest.fn().mockResolvedValue(true),
    claim: jest.fn().mockResolvedValue(null),
    renew: jest.fn().mockResolvedValue(true),
    release: jest.fn().mockResolvedValue(undefined),
    find: jest.fn(async (_id: string) => ({
      ...record,
      sources: [...record.sources],
    })),
    prepare: jest.fn(async (_id, copy) => void Object.assign(record, copy)),
    setStage: jest.fn().mockResolvedValue(undefined),
    addSourceResult: jest.fn(async (_id, result) => {
      record.sources.push(result);
    }),
    log: jest.fn().mockResolvedValue(undefined),
    close: jest.fn(async (_id, status) => {
      record.status = status;
      return true;
    }),
    missOverdue: jest.fn().mockResolvedValue([]),
    skipQueued: jest.fn().mockResolvedValue([]),
    cancelAbandoned: jest.fn().mockResolvedValue([]),
  };
  return { record, store };
};

export const createFakeArticles = () => {
  const stored: TAiNewArticle[] = [];
  const store: TArticleStore = {
    findKnown: async (hashes) =>
      new Set(
        stored
          .flatMap((article) => [article.url_hash, ...article.alias_hashes])
          .filter((hash) => hashes.includes(hash)),
      ),
    countForDay: async (source, day_key) =>
      stored.filter(
        (article) => article.source === source && article.day_key === day_key,
      ).length,
    add: async (article) => {
      const same = stored.find((old) => old.url_hash === article.url_hash);
      if (same) same.alias_hashes.push(...article.alias_hashes);
      else stored.push(article);
      return !same;
    },
  };
  return { stored, store };
};

export const createFakeFetcher = (): jest.Mocked<TSourceFetcher> => ({
  list: jest.fn(),
  fetchArticle: jest.fn(async (url, _source, _options) => articleAt(url)),
});
