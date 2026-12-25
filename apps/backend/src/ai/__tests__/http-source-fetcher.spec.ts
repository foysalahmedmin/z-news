/**
 * The real fetcher against a small web server on this machine. Only the address guard is
 * replaced, because it would refuse the server.
 */
import http from 'http';
import { AddressInfo } from 'net';
import { Agent } from 'undici';
import { createHttpSourceFetcher } from '../adapters/http/http-source-fetcher.adapter';
import { createPoliteClient } from '../adapters/http/polite-client';
import { TAiSourceConfig } from '../domain/ai.type';

type THandler = (req: http.IncomingMessage, res: http.ServerResponse) => void;

const words = (count: number) => Array(count).fill('সংবাদ').join(' ');
const page = (head: string, body: string) =>
  `<!doctype html><html><head><title>পাতা</title>${head}</head><body>${body}</body></html>`;
const story = `<article><h1>শিরোনাম</h1><p>${words(80)}</p><p>${words(90)}</p></article>`;

let routes: Record<string, THandler | string>;
let requests: { path: string; at: number; agent?: string }[];
let server: http.Server;
let origin: string;

const client = createPoliteClient({
  user_agent: 'TestBot/1.0',
  guard: { assertUrl: () => undefined, dispatcher: new Agent() },
  retry_waits_ms: [1, 1],
});
const fetcher = createHttpSourceFetcher(client);
const options = () => ({
  min_request_gap_ms: 0,
  signal: new AbortController().signal,
});
const source = (config: Partial<TAiSourceConfig> = {}): TAiSourceConfig => ({
  homepage_url: origin,
  feed_urls: [],
  sitemap_urls: [],
  listing_urls: [],
  allowed_hosts: ['127.0.0.1'],
  live_url_patterns: [],
  ...config,
});
const status =
  (code: number, headers: http.OutgoingHttpHeaders = {}): THandler =>
  (_req, res) =>
    res.writeHead(code, headers).end();
const seen = (path: string) => requests.filter((r) => r.path === path).length;

// A new port for every test, so robots.txt is read again.
beforeEach(async () => {
  routes = {};
  requests = [];
  server = http.createServer((req, res) => {
    const path = req.url!;
    requests.push({ path, at: Date.now(), agent: req.headers['user-agent'] });
    const route = routes[path];
    if (typeof route === 'function') return route(req, res);
    if (route === undefined) return res.writeHead(404).end();
    const type = route.startsWith('<!doctype') ? 'text/html' : 'text/xml';
    res.writeHead(200, { 'content-type': `${type}; charset=utf-8` }).end(route);
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterEach(async () => {
  server.closeAllConnections();
  await new Promise((done) => server.close(done));
});
afterAll(() => client.close());

describe('listing', () => {
  it('reads feeds first and leaves the sitemap alone', async () => {
    routes['/rss'] =
      '<rss><channel><item><link>/news/1</link></item></channel></rss>';
    const listing = await fetcher.list(
      source({
        feed_urls: [`${origin}/rss`, `${origin}/missing`],
        sitemap_urls: [`${origin}/sitemap.xml`],
      }),
      options(),
    );
    expect(listing.items).toEqual([{ url: `${origin}/news/1` }]);
    expect(listing.errors).toEqual([`HTTP 404: ${origin}/missing`]);
    expect(seen('/sitemap.xml')).toBe(0);
    expect(requests[0].agent).toBe('TestBot/1.0');
  });

  it('asks only for changes the second time', async () => {
    routes['/rss'] = (req, res) =>
      req.headers['if-none-match'] === '"v1"'
        ? res.writeHead(304).end()
        : res
            .writeHead(200, { 'content-type': 'text/xml', etag: '"v1"' })
            .end('<rss><channel><item><link>/1</link></item></channel></rss>');
    const config = source({ feed_urls: [`${origin}/rss`] });
    const first = await fetcher.list(config, options());
    expect(first.feed_state).toMatchObject([
      { url: `${origin}/rss`, etag: '"v1"' },
    ]);
    const second = await fetcher.list(config, {
      ...options(),
      feed_state: first.feed_state,
    });
    expect(second.items).toEqual([]);
    expect(second.feed_state).toEqual(first.feed_state);
  });

  it('falls back to a sitemap index, then to links on a page', async () => {
    routes['/index.xml'] =
      `<sitemapindex><sitemap><loc>${origin}/today.xml</loc></sitemap></sitemapindex>`;
    routes['/today.xml'] =
      `<urlset><url><loc>${origin}/news/2</loc></url></urlset>`;
    routes['/latest'] = page(
      '',
      '<a href="/news/3">3</a><a href="https://other.example/x">x</a><a href="mailto:a@b.c">m</a>',
    );
    const broken = { feed_urls: [`${origin}/nofeed`] };
    expect(
      (
        await fetcher.list(
          source({ ...broken, sitemap_urls: [`${origin}/index.xml`] }),
          options(),
        )
      ).items,
    ).toEqual([{ url: `${origin}/news/2` }]);
    expect(
      (
        await fetcher.list(
          source({ ...broken, listing_urls: [`${origin}/latest`] }),
          options(),
        )
      ).items,
    ).toEqual([{ url: `${origin}/news/3` }]);
    await expect(fetcher.list(source(broken), options())).rejects.toMatchObject(
      { kind: 'gone' },
    );
  });
});

describe('articles', () => {
  it('extracts text, date, canonical address and language', async () => {
    routes['/news/1?utm_source=rss'] = page(
      `<link rel="canonical" href="/news/1"><meta property="og:title" content="আসল শিরোনাম">
       <meta property="article:published_time" content="2026-12-25T06:00:00+06:00">
       <meta property="og:image" content="/pic.jpg"><script>window.x = 1</script>`,
      `<nav>মেনু</nav>${story}<footer>যোগাযোগ</footer>`,
    );
    const article = await fetcher.fetchArticle(
      `${origin}/news/1?utm_source=rss`,
      source(),
      options(),
    );
    expect(article).toMatchObject({
      canonical_url: `${origin}/news/1`,
      title: 'আসল শিরোনাম',
      language: 'bn',
      published_at: new Date('2026-12-25T00:00:00Z'),
      image_url: `${origin}/pic.jpg`,
      content_kind: 'article',
      content_status: 'full',
      extraction_method: 'readability',
    });
    expect(article.word_count).toBeGreaterThanOrEqual(170);
    expect(article.body_text).not.toContain('মেনু');
  });

  it('uses the selectors of the source and removes what it lists', async () => {
    routes['/a'] = page(
      '',
      `<h2 class="t">শিরোনাম</h2><time datetime="2026-12-24T00:00:00Z">কাল</time>
       <div class="body"><p>${words(10)}</p><p class="ad">বিজ্ঞাপন</p></div>`,
    );
    const article = await fetcher.fetchArticle(
      `${origin}/a`,
      source({
        selectors: {
          title: '.t',
          content: '.body',
          published_at: 'time',
          exclude: ['.ad'],
        },
      }),
      options(),
    );
    expect(article).toMatchObject({
      title: 'শিরোনাম',
      body_text: words(10),
      published_at: new Date('2026-12-24T00:00:00Z'),
      extraction_method: 'selectors',
      content_status: 'partial', // under 150 words
    });
  });

  it('marks paywalled pages and live blogs', async () => {
    const ld = (data: object) =>
      `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
    routes['/paid'] = page(
      ld({ '@type': 'NewsArticle', isAccessibleForFree: 'False' }),
      story,
    );
    routes['/live'] = page(
      ld({ '@graph': [{ '@type': 'LiveBlogPosting' }] }),
      story,
    );
    expect(
      await fetcher.fetchArticle(`${origin}/paid`, source(), options()),
    ).toMatchObject({ content_status: 'partial', content_kind: 'article' });
    expect(
      await fetcher.fetchArticle(`${origin}/live`, source(), options()),
    ).toMatchObject({ content_status: 'full', content_kind: 'live' });
  });

  it('ignores a canonical link to the front page', async () => {
    routes['/news/9'] = page('<link rel="canonical" href="/">', story);
    expect(
      (await fetcher.fetchArticle(`${origin}/news/9`, source(), options()))
        .canonical_url,
    ).toBe(`${origin}/news/9`);
  });

  it('never opens what robots.txt forbids, also behind a redirect', async () => {
    routes['/robots.txt'] = (_req, res) =>
      res
        .writeHead(200, { 'content-type': 'text/plain' })
        .end('User-agent: TestBot\nDisallow: /private');
    routes['/private/1'] = page('', story);
    routes['/moved'] = status(302, { location: '/private/1' });
    for (const path of ['/private/1', '/moved']) {
      await expect(
        fetcher.fetchArticle(origin + path, source(), options()),
      ).rejects.toMatchObject({ kind: 'robots' });
    }
    expect(seen('/private/1')).toBe(0);
    expect(seen('/robots.txt')).toBe(1);
  });

  it('opens nothing while robots.txt cannot be read', async () => {
    routes['/robots.txt'] = status(503);
    routes['/a'] = page('', story);
    await expect(
      fetcher.fetchArticle(`${origin}/a`, source(), options()),
    ).rejects.toMatchObject({ kind: 'busy' });
    expect(seen('/a')).toBe(0);
  });

  it('does not follow a redirect to another host', async () => {
    routes['/away'] = status(301, { location: 'http://localhost:1/' });
    await expect(
      fetcher.fetchArticle(`${origin}/away`, source(), options()),
    ).rejects.toMatchObject({ kind: 'refused-address' });
  });

  it('retries a busy server, not a refusal', async () => {
    let calls = 0;
    routes['/busy'] = (req, res) => {
      calls += 1;
      if (calls < 3) return status(503)(req, res);
      res.writeHead(200, { 'content-type': 'text/html' }).end(page('', story));
    };
    routes['/no'] = status(403);
    await expect(
      fetcher.fetchArticle(`${origin}/busy`, source(), options()),
    ).resolves.toMatchObject({ content_status: 'full' });
    await expect(
      fetcher.fetchArticle(`${origin}/no`, source(), options()),
    ).rejects.toMatchObject({ kind: 'denied' });
    expect(seen('/no')).toBe(1);
  });

  it('refuses files, huge pages and pages without text', async () => {
    routes['/pdf'] = (_req, res) =>
      res.writeHead(200, { 'content-type': 'application/pdf' }).end('x');
    routes['/huge'] = (_req, res) =>
      res
        .writeHead(200, { 'content-type': 'text/html' })
        .end(Buffer.alloc(5 * 1024 * 1024 + 1, 'a'));
    routes['/empty'] = page('', '');
    for (const path of ['/pdf', '/huge', '/empty']) {
      await expect(
        fetcher.fetchArticle(origin + path, source(), options()),
      ).rejects.toMatchObject({ kind: 'unusable' });
    }
  });

  it('keeps a pause between requests to one host', async () => {
    routes['/a'] = page('', story);
    const slow = { ...options(), min_request_gap_ms: 60 };
    await Promise.all([
      fetcher.fetchArticle(`${origin}/a`, source(), slow),
      fetcher.fetchArticle(`${origin}/a`, source(), slow),
    ]);
    const times = requests.map((r) => r.at);
    for (let i = 1; i < times.length; i++) {
      expect(times[i] - times[i - 1]).toBeGreaterThanOrEqual(55);
    }
  });

  it('stops at once when it is told to', async () => {
    routes['/slow'] = () => undefined; // never answers
    const stop = new AbortController();
    const waiting = fetcher.fetchArticle(`${origin}/slow`, source(), {
      min_request_gap_ms: 0,
      signal: stop.signal,
    });
    setTimeout(() => stop.abort(new Error('stopped')), 50);
    await expect(waiting).rejects.toThrow('stopped');
  });
});
