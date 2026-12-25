import {
  TAiFeedState,
  TAiListedItem,
  TAiSettings,
  TAiSource,
  TAiSourceResult,
} from '../../domain/ai.type';
import { AiFetchError } from '../../domain/fetch-error';
import { isSourceDue, nextHealth } from '../../domain/source.util';
import { isAllowedHost, normalizeUrl, urlHash } from '../../domain/url.util';
import { TArticleStore } from '../../ports/article-store.port';
import { TNotifier } from '../../ports/notifier.port';
import { TAiRunRecord, TRunStore } from '../../ports/run-store.port';
import { TSourceFetcher } from '../../ports/source-fetcher.port';
import { TSourceStore } from '../../ports/source-store.port';

const MINUTE = 60 * 1000;
const RUN_LIMIT_MS = 20 * MINUTE;
const SOURCE_LIMIT_MS = 3 * MINUTE;
const SOURCES_URL = '/admin/ai-automation/sources';

type TCandidate = TAiListedItem & { hash: string };

type TDeps = {
  fetcher: TSourceFetcher;
  sources: TSourceStore;
  articles: TArticleStore;
  runs: TRunStore;
  notifier: TNotifier;
  gate: (run_id: string) => Promise<'go' | 'pause' | 'stop'>;
  limits?: { run_ms: number; source_ms: number };
};

// The outlet itself said no, by its robots.txt or with 401, 403 or 451.
const isRefusal = (error: unknown) =>
  error instanceof AiFetchError && ['denied', 'robots'].includes(error.kind);

// Newest first, inside the time window, on the outlet's own hosts, each page once.
const candidatesOf = (
  items: TAiListedItem[],
  source: TAiSource,
  oldest: number,
): TCandidate[] => {
  const unique = new Map<string, TCandidate>();
  for (const item of items) {
    if (!isAllowedHost(item.url, source.allowed_hosts)) continue;
    if (item.published_at && item.published_at.getTime() < oldest) continue;
    const hash = urlHash(normalizeUrl(item.url));
    if (!unique.has(hash)) unique.set(hash, { ...item, hash });
  }
  // Items without a time keep the outlet's own order, before the dated ones.
  return [...unique.values()].sort(
    (a, b) =>
      (b.published_at?.getTime() ?? Infinity) -
        (a.published_at?.getTime() ?? Infinity) || 0,
  );
};

export const createCollectionService = ({
  fetcher,
  sources,
  articles,
  runs,
  notifier,
  gate,
  limits = { run_ms: RUN_LIMIT_MS, source_ms: SOURCE_LIMIT_MS },
}: TDeps) => {
  const store = async (
    item: TCandidate,
    source: TAiSource,
    run: TAiRunRecord,
    options: { min_request_gap_ms: number; signal: AbortSignal },
  ) => {
    const { published_at, ...article } = await fetcher.fetchArticle(
      item.url,
      source,
      options,
    );
    const fetched_at = new Date();
    const time = published_at ?? item.published_at;
    const url_hash = urlHash(article.canonical_url);
    const added = await articles.add({
      ...article,
      source: source.id,
      run: run.id,
      url_hash,
      alias_hashes: [
        ...new Set([item.hash, urlHash(normalizeUrl(article.url))]),
      ].filter((hash) => hash !== url_hash),
      category_hint: item.category_hint,
      // An outlet's clock can be ahead of ours.
      published_at: time && time < fetched_at ? time : fetched_at,
      is_published_at_guessed: !time,
      fetched_at,
      day_key: run.day_key,
    });
    return { added, is_partial: article.content_status === 'partial' };
  };

  // Null when the run is to stop or pause before the source is done.
  const collectSource = async (
    source: TAiSource,
    run: TAiRunRecord,
    { collector }: TAiSettings,
    signal: AbortSignal,
  ): Promise<TAiSourceResult | null> => {
    const started = Date.now();
    const result: TAiSourceResult = {
      source: source.id,
      name: source.name,
      status: 'ok',
      found: 0,
      added: 0,
      partial: 0,
      duplicates: 0,
      failed: 0,
      duration_ms: 0,
    };
    const options = {
      min_request_gap_ms: collector.min_request_gap_ms,
      signal: AbortSignal.any([signal, AbortSignal.timeout(limits.source_ms)]),
    };
    // Saved only when nothing is left over: with it, an unchanged feed is not listed again.
    let feed_state: TAiFeedState[] | undefined;
    let refusals = 0;

    const fail = (error: unknown) => {
      signal.throwIfAborted();
      if (options.signal.aborted) {
        result.error = `Not finished within ${limits.source_ms / MINUTE} minutes`;
        return;
      }
      if (isRefusal(error)) refusals++;
      result.error = error instanceof Error ? error.message : String(error);
    };

    try {
      const listing = await fetcher.list(source, {
        ...options,
        feed_state: source.feed_state,
      });
      if (listing.errors.length) result.error = listing.errors[0];

      const candidates = candidatesOf(
        listing.items,
        source,
        started - collector.window_hours * 60 * MINUTE,
      );
      const known = await articles.findKnown(
        candidates.map(({ hash }) => hash),
      );
      const fresh = candidates.filter(({ hash }) => !known.has(hash));
      result.found = fresh.length;
      result.duplicates = candidates.length - fresh.length;

      const left_today = source.max_items_per_day
        ? source.max_items_per_day -
          (await articles.countForDay(source.id, run.day_key))
        : Infinity;
      const todo = fresh.slice(
        0,
        Math.max(0, Math.min(source.max_items_per_run, left_today)),
      );

      let read = 0;
      for (const item of todo) {
        if ((await gate(run.id)) !== 'go') return null;
        try {
          const { added, is_partial } = await store(item, source, run, options);
          read++;
          if (added) {
            result.added++;
            if (is_partial) result.partial++;
          } else result.duplicates++;
        } catch (error) {
          const kind = error instanceof AiFetchError ? error.kind : undefined;
          // A page that is gone is no fault of the source.
          if (kind === 'gone') continue;
          result.failed++;
          fail(error);
          // The outlet is busy, or time is over: the rest waits for the next run.
          if (kind === 'busy' || options.signal.aborted) break;
        }
      }
      if (todo.length === fresh.length && !result.failed) {
        feed_state = listing.feed_state;
      }
      if (result.failed && !read) result.status = 'failed';
      else if (result.error) result.status = 'partial';
    } catch (error) {
      fail(error);
      result.status = 'failed';
    }

    const health = nextHealth(
      source.health,
      result,
      result.status === 'failed' && refusals > 0,
      new Date(),
    );
    await sources.saveOutcome(source.id, { health, feed_state });
    if (
      health.status !== source.health.status &&
      (health.status === 'failing' || health.status === 'blocked')
    ) {
      await notifier.alert({
        title: `News source ${health.status}: ${source.name}`,
        message:
          health.status === 'blocked'
            ? `The outlet refuses our requests (${health.last_error}). It is not fetched again until its terms are reviewed.`
            : `${health.consecutive_failures} runs in a row could not read it: ${health.last_error}`,
        url: SOURCES_URL,
      });
    }
    result.duration_ms = Date.now() - started;
    return result;
  };

  return {
    // Rejects only when `signal` ends it; whatever is wrong with a source stays with that source.
    async collect(run_id: string, signal: AbortSignal): Promise<void> {
      const run = await runs.find(run_id);
      const settings = run.settings!;
      const first = await gate(run_id);
      if (first !== 'go') {
        await runs.log(run_id, 'warn', 'Nothing collected: Collector is off');
        return;
      }

      // After a crash the sources that were done are not fetched again.
      const done = new Set(run.sources.map(({ source }) => source));
      const queue = (await sources.listReady(new Date())).filter(
        (source) =>
          !done.has(source.id) &&
          isSourceDue(source, settings.schedule.times, run.slot_time),
      );
      if (!queue.length && !done.size) {
        await runs.log(run_id, 'warn', 'No source is ready to be fetched');
      }

      const deadline = Date.now() + limits.run_ms;
      let halted = false;
      const work = async () => {
        while (!halted && queue.length) {
          signal.throwIfAborted();
          const source = queue.shift()!;
          if (Date.now() > deadline) {
            await runs.addSourceResult(run_id, {
              source: source.id,
              name: source.name,
              status: 'failed',
              found: 0,
              added: 0,
              partial: 0,
              duplicates: 0,
              failed: 0,
              error: `Not reached within ${limits.run_ms / MINUTE} minutes`,
              duration_ms: 0,
            });
            continue;
          }
          const result = await collectSource(source, run, settings, signal);
          if (!result) {
            halted = true;
            await runs.log(run_id, 'warn', `Stopped at ${source.name}`);
            return;
          }
          await runs.addSourceResult(run_id, result);
        }
      };
      await Promise.all(
        Array.from(
          {
            length: Math.min(
              settings.collector.max_parallel_hosts,
              queue.length,
            ),
          },
          work,
        ),
      );
    },
  };
};

export type TCollectionService = ReturnType<typeof createCollectionService>;
