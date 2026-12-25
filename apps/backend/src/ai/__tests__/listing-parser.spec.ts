import { parseFeed, parseSitemap } from '../adapters/http/listing-parser';

const base = 'https://example.com/feed';

describe('parseFeed', () => {
  it('reads RSS, also when a namespaced tag repeats a name', () => {
    const xml = `<?xml version="1.0"?><rss version="2.0" xmlns:media="m"><channel>
      <title>Outlet</title>
      <item><title><![CDATA[ঢাকায় <b>বৃষ্টি</b> &amp; যানজট]]></title>
        <media:title>photo</media:title><link>https://example.com/1</link>
        <pubDate>Fri, 25 Dec 2026 06:00:00 +0600</pubDate>
        <category>জাতীয়</category><category>ঢাকা</category></item>
      <item><title>No link</title><guid isPermaLink="true">https://example.com/2</guid></item>
      <item><title>Relative</title><link>/3</link><pubDate>soon</pubDate></item>
      <item><title>Nothing to open</title></item>
    </channel></rss>`;
    expect(parseFeed(xml, base)).toEqual([
      {
        url: 'https://example.com/1',
        published_at: new Date('2026-12-25T00:00:00Z'),
        category_hint: 'জাতীয়',
      },
      { url: 'https://example.com/2' },
      { url: 'https://example.com/3' },
    ]);
  });

  it('reads a feed with a single item, Atom and RSS 1.0', () => {
    expect(
      parseFeed(
        '<rss><channel><item><link>https://example.com/1</link></item></channel></rss>',
        base,
      ),
    ).toHaveLength(1);
    expect(
      parseFeed(
        `<feed xmlns="http://www.w3.org/2005/Atom"><entry><title type="html">T</title>
         <link rel="self" href="https://example.com/self"/><link href="/a"/>
         <category term="world"/><updated>2026-12-25T00:00:00Z</updated></entry></feed>`,
        base,
      ),
    ).toEqual([
      {
        url: 'https://example.com/a',
        published_at: new Date('2026-12-25T00:00:00Z'),
        category_hint: 'world',
      },
    ]);
    expect(
      parseFeed(
        '<rdf:RDF><item><link>https://example.com/r</link><dc:date>2026-12-25</dc:date></item></rdf:RDF>',
        base,
      ),
    ).toMatchObject([
      { url: 'https://example.com/r', published_at: new Date('2026-12-25') },
    ]);
  });

  it('accepts an empty feed and refuses a web page', () => {
    expect(parseFeed('<rss><channel></channel></rss>', base)).toEqual([]);
    expect(() => parseFeed('<html><body>Hi</body></html>', base)).toThrow(
      'Not a feed',
    );
  });
});

describe('parseSitemap', () => {
  it('prefers the news date', () => {
    const { items, sitemaps } = parseSitemap(
      `<urlset xmlns:news="n"><url><loc>https://example.com/1</loc><lastmod>2020-01-01</lastmod>
        <news:news><news:publication_date>2026-12-25T01:00:00Z</news:publication_date>
        <news:title>শিরোনাম</news:title></news:news></url></urlset>`,
      base,
    );
    expect(sitemaps).toEqual([]);
    expect(items).toEqual([
      {
        url: 'https://example.com/1',
        published_at: new Date('2026-12-25T01:00:00Z'),
      },
    ]);
  });

  it('lists nested sitemaps, newest first', () => {
    expect(
      parseSitemap(
        `<sitemapindex><sitemap><loc>https://example.com/old.xml</loc><lastmod>2025-01-01</lastmod></sitemap>
         <sitemap><loc>https://example.com/new.xml</loc><lastmod>2026-12-25</lastmod></sitemap></sitemapindex>`,
        base,
      ).sitemaps,
    ).toEqual(['https://example.com/new.xml', 'https://example.com/old.xml']);
  });
});
