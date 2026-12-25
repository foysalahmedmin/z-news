import { TAiListedItem, TAiSource } from '../domain/ai.type';
import { AiFetchError } from '../domain/fetch-error';
import { TAiRunRecord } from '../ports/run-store.port';
import { createCollectionService } from '../services/collector/collection.service';
import {
  articleAt,
  createFakeArticles,
  createFakeFetcher,
  createFakeRuns,
  settingsWith,
  sourceWith,
} from './fakes';

const ago = (hours: number) => new Date(Date.now() - hours * 3600 * 1000);

const setup = (
  sources: TAiSource[],
  {
    run,
    limits,
  }: {
    run?: Partial<TAiRunRecord>;
    limits?: { run_ms: number; source_ms: number };
  } = {},
) => {
  const fetcher = createFakeFetcher();
  const articles = createFakeArticles();
  const runs = createFakeRuns(run);
  const saveOutcome = jest.fn().mockResolvedValue(undefined);
  const alert = jest.fn().mockResolvedValue(undefined);
  const gate = jest.fn().mockResolvedValue('go');
  const controller = new AbortController();
  const service = createCollectionService({
    fetcher,
    articles: articles.store,
    runs: runs.store,
    sources: { listReady: async () => sources, saveOutcome },
    notifier: { alert },
    gate,
    limits,
  });

  // What each outlet lists, by source id.
  const lists = (pages: Record<string, TAiListedItem[] | Error>) =>
    fetcher.list.mockImplementation(async (source) => {
      const page = pages[(source as TAiSource).id];
      if (page instanceof Error) throw page;
      return {
        items: page,
        feed_state: [{ url: 'feed', etag: 'new' }],
        errors: [],
      };
    });

  return {
    fetcher,
    stored: articles.stored,
    runs,
    saveOutcome,
    alert,
    gate,
    controller,
    lists,
    collect: () => service.collect('run', controller.signal),
    results: () => runs.record.sources,
  };
};

const items = (host: string, count: number) =>
  Array.from({ length: count }, (_, i) => ({
    url: `https://${host}.com/${i + 1}`,
    published_at: ago(i + 1),
  }));

describe('collecting a source', () => {
  it('stores new articles with the day of the slot', async () => {
    const t = setup([sourceWith('a')]);
    t.lists({ a: items('a', 2) });

    await t.collect();

    expect(t.stored).toHaveLength(2);
    expect(t.stored[0]).toMatchObject({
      source: 'a',
      run: 'run',
      day_key: '2026-11-16',
      is_published_at_guessed: false,
    });
    expect(t.results()).toEqual([
      expect.objectContaining({
        source: 'a',
        status: 'ok',
        found: 2,
        added: 2,
      }),
    ]);
    expect(t.saveOutcome).toHaveBeenCalledWith('a', {
      health: expect.objectContaining({ status: 'ok' }),
      feed_state: [{ url: 'feed', etag: 'new' }],
    });
  });

  it('leaves out what is too old, on another host, listed twice or known', async () => {
    const t = setup([sourceWith('a')]);
    t.lists({ a: items('a', 1) });
    await t.collect();
    t.runs.record.sources = [];
    t.fetcher.fetchArticle.mockClear();

    t.lists({
      a: [
        { url: 'https://a.com/1?utm_source=rss' },
        { url: 'https://a.com/new' },
        { url: 'https://a.com/new#top' },
        { url: 'https://a.com/old', published_at: ago(30) },
        { url: 'https://ads.example/x' },
      ],
    });
    await t.collect();

    expect(t.fetcher.fetchArticle.mock.calls.map(([url]) => url)).toEqual([
      'https://a.com/new',
    ]);
    expect(t.results()[0]).toMatchObject({ found: 1, added: 1, duplicates: 1 });
  });

  it('remembers every address that leads to the same page', async () => {
    const t = setup([sourceWith('a')]);
    t.fetcher.fetchArticle.mockImplementation(async (url) =>
      articleAt(url, { canonical_url: 'https://a.com/story' }),
    );
    t.lists({ a: items('a', 2) });
    await t.collect();
    expect(t.stored).toHaveLength(1);
    expect(t.results()[0]).toMatchObject({ added: 1, duplicates: 1 });

    t.runs.record.sources = [];
    t.fetcher.fetchArticle.mockClear();
    await t.collect();
    expect(t.fetcher.fetchArticle).not.toHaveBeenCalled();
  });

  it('takes the newest ones up to the quotas and lists the rest again next time', async () => {
    const t = setup([
      sourceWith('a', { max_items_per_run: 2 }),
      sourceWith('b', { max_items_per_day: 1 }),
    ]);
    t.lists({ a: items('a', 3).reverse(), b: items('b', 3) });

    await t.collect();

    expect(t.stored.map(({ canonical_url }) => canonical_url).sort()).toEqual([
      'https://a.com/1',
      'https://a.com/2',
      'https://b.com/1',
    ]);
    for (const [, outcome] of t.saveOutcome.mock.calls) {
      expect(outcome.feed_state).toBeUndefined();
    }
  });

  it('does not believe a time in the future, or guess one in silence', async () => {
    const t = setup([sourceWith('a')]);
    t.lists({
      a: [
        { url: 'https://a.com/1', published_at: ago(-5) },
        { url: 'https://a.com/2' },
      ],
    });

    await t.collect();

    const byUrl = Object.fromEntries(t.stored.map((a) => [a.canonical_url, a]));
    expect(byUrl['https://a.com/1'].published_at).toEqual(
      byUrl['https://a.com/1'].fetched_at,
    );
    expect(byUrl['https://a.com/2'].is_published_at_guessed).toBe(true);
  });
});

describe('when something is wrong with a source', () => {
  it('goes on with the others', async () => {
    const t = setup([sourceWith('a'), sourceWith('b')]);
    t.lists({ a: new AiFetchError('network', 'HTTP 500'), b: items('b', 1) });

    await t.collect();

    expect(t.results()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          source: 'a',
          status: 'failed',
          error: 'HTTP 500',
        }),
        expect.objectContaining({ source: 'b', status: 'ok' }),
      ]),
    );
  });

  it('skips single pages and reads their list again next time', async () => {
    const t = setup([sourceWith('a')]);
    t.lists({ a: items('a', 3) });
    t.fetcher.fetchArticle
      .mockRejectedValueOnce(new AiFetchError('gone', 'HTTP 404'))
      .mockRejectedValueOnce(new AiFetchError('unusable', 'No text'));

    await t.collect();

    expect(t.results()[0]).toMatchObject({
      status: 'partial',
      added: 1,
      failed: 1,
      error: 'No text',
    });
    expect(t.saveOutcome.mock.calls[0][1].feed_state).toBeUndefined();
  });

  it('stops asking an outlet that is busy', async () => {
    const t = setup([sourceWith('a')]);
    t.lists({ a: items('a', 5) });
    t.fetcher.fetchArticle.mockRejectedValue(
      new AiFetchError('busy', 'HTTP 429'),
    );

    await t.collect();

    expect(t.fetcher.fetchArticle).toHaveBeenCalledTimes(1);
  });

  it('blocks an outlet that keeps refusing and tells the admins once', async () => {
    const source = sourceWith('a', {
      health: {
        status: 'degraded',
        consecutive_failures: 2,
        consecutive_denials: 2,
      },
    });
    const t = setup([source]);
    t.lists({ a: items('a', 2) });
    t.fetcher.fetchArticle.mockRejectedValue(
      new AiFetchError('denied', 'HTTP 403'),
    );

    await t.collect();

    expect(t.saveOutcome).toHaveBeenCalledWith(
      'a',
      expect.objectContaining({
        health: expect.objectContaining({ status: 'blocked' }),
      }),
    );
    expect(t.alert).toHaveBeenCalledTimes(1);
  });

  it('gives up on a source that takes too long and keeps what it has', async () => {
    const t = setup([sourceWith('a')], {
      limits: { run_ms: 60_000, source_ms: 40 },
    });
    t.lists({ a: items('a', 2) });
    t.fetcher.fetchArticle
      .mockImplementationOnce(async (url) => articleAt(url))
      .mockImplementationOnce(
        (_url, _source, { signal }) =>
          new Promise((_resolve, reject) =>
            signal.addEventListener('abort', () => reject(signal.reason)),
          ),
      );

    await t.collect();

    expect(t.results()[0]).toMatchObject({ status: 'partial', added: 1 });
    expect(t.results()[0].error).toMatch(/Not finished within/);
  });
});

describe('the run as a whole', () => {
  it('skips sources that were done before a crash', async () => {
    const t = setup([sourceWith('a'), sourceWith('b')]);
    t.lists({ a: items('a', 1), b: items('b', 1) });
    await t.runs.store.addSourceResult('run', {
      source: 'a',
      name: 'a',
      status: 'ok',
      found: 1,
      added: 1,
      partial: 0,
      duplicates: 0,
      failed: 0,
      duration_ms: 1,
    });

    await t.collect();

    expect(t.fetcher.list).toHaveBeenCalledTimes(1);
    expect(t.results().map(({ source }) => source)).toEqual(['a', 'b']);
  });

  it('takes only sources that are due in this slot', async () => {
    const t = setup([
      sourceWith('a', { schedule_slots: ['00:00'] }),
      sourceWith('b', { schedule_slots: ['12:00'] }),
    ]);
    t.lists({ a: items('a', 1), b: items('b', 1) });
    await t.collect();
    expect(t.results().map(({ source }) => source)).toEqual(['b']);
  });

  it('stops before the next item when it is switched off or cancelled', async () => {
    const t = setup([sourceWith('a')]);
    t.lists({ a: items('a', 5) });
    t.gate
      .mockResolvedValueOnce('go')
      .mockResolvedValueOnce('go')
      .mockResolvedValue('stop');

    await t.collect();

    expect(t.fetcher.fetchArticle).toHaveBeenCalledTimes(1);
    expect(t.results()).toEqual([]);
    expect(t.saveOutcome).not.toHaveBeenCalled();
  });

  it('rejects at once when it is aborted, without blaming the source', async () => {
    const t = setup([sourceWith('a')]);
    t.lists({ a: items('a', 2) });
    t.fetcher.fetchArticle.mockImplementation(async () => {
      t.controller.abort(new Error('shutdown'));
      throw t.controller.signal.reason;
    });

    await expect(t.collect()).rejects.toThrow('shutdown');
    expect(t.saveOutcome).not.toHaveBeenCalled();
    expect(t.results()).toEqual([]);
  });

  it('notes the sources it had no time for', async () => {
    const t = setup([sourceWith('a'), sourceWith('b')], {
      run: {
        settings: settingsWith({
          collector: { ...settingsWith().collector, max_parallel_hosts: 1 },
        }),
      },
      limits: { run_ms: -1, source_ms: 1000 },
    });
    await t.collect();
    expect(t.results()).toHaveLength(2);
    expect(t.fetcher.list).not.toHaveBeenCalled();
    expect(t.saveOutcome).not.toHaveBeenCalled();
  });
});
