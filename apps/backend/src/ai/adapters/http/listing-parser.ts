import { XMLParser } from 'fast-xml-parser';
import { TAiListedItem } from '../../domain/ai.type';
import { AiFetchError } from '../../domain/fetch-error';
import { cleanText } from '../../domain/text.util';

type TNode = Record<string, unknown>;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@',
  parseTagValue: false,
  htmlEntities: true,
});

const parse = (xml: string, url: string): TNode => {
  try {
    return parser.parse(xml);
  } catch (error) {
    throw new AiFetchError(
      'unusable',
      `Broken XML (${(error as Error).message}): ${url}`,
    );
  }
};

const list = (value: unknown): TNode[] =>
  (Array.isArray(value) ? value : value ? [value] : []) as TNode[];

const textOf = (value: unknown): string | undefined => {
  const first = Array.isArray(value) ? value[0] : value;
  const raw =
    first && typeof first === 'object' ? (first as TNode)['#text'] : first;
  const text = cleanText(String(raw ?? '').replace(/<[^>]+>/g, ' '));
  return text || undefined;
};

export const toDate = (value?: string): Date | undefined => {
  const date = new Date(value ?? NaN);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

const atomLink = (entry: TNode): string | undefined => {
  const links = list(entry.link);
  const main = links.find((l) => !l['@rel'] || l['@rel'] === 'alternate');
  return (main ?? links[0])?.['@href'] as string | undefined;
};

const absolute = (url: string | undefined, base: string) =>
  url && URL.canParse(url, base) ? new URL(url, base).href : undefined;

const toItem = (
  url: string | undefined,
  base: string,
  rest: Omit<TAiListedItem, 'url'>,
): TAiListedItem[] => {
  const address = absolute(url, base);
  return address ? [{ url: address, ...rest }] : [];
};

// RSS 2.0, RSS 1.0 (RDF) and Atom.
export const parseFeed = (xml: string, url: string): TAiListedItem[] => {
  const root = parse(xml, url);
  const rss = root.rss as TNode | undefined;
  const rdf = root['rdf:RDF'] as TNode | undefined;
  const atom = root.feed as TNode | undefined;
  if (!rss && !rdf && !atom) {
    throw new AiFetchError('unusable', `Not a feed: ${url}`);
  }
  if (atom) {
    return list(atom.entry).flatMap((entry) =>
      toItem(atomLink(entry), url, {
        published_at: toDate(textOf(entry.published) ?? textOf(entry.updated)),
        category_hint: list(entry.category)[0]?.['@term'] as string | undefined,
      }),
    );
  }
  const items = rss ? (rss.channel as TNode | undefined)?.item : rdf?.item;
  return list(items).flatMap((item) => {
    const guid = textOf(item.guid);
    const link =
      textOf(item.link) ?? (guid?.startsWith('http') ? guid : undefined);
    return toItem(link, url, {
      published_at: toDate(textOf(item.pubDate) ?? textOf(item['dc:date'])),
      category_hint: textOf(item.category),
    });
  });
};

// A sitemap lists pages; a sitemap index lists more sitemaps, newest first here.
export const parseSitemap = (
  xml: string,
  url: string,
): { items: TAiListedItem[]; sitemaps: string[] } => {
  const root = parse(xml, url);
  if (root.sitemapindex === undefined && root.urlset === undefined) {
    throw new AiFetchError('unusable', `Not a sitemap: ${url}`);
  }
  const index = root.sitemapindex as TNode | undefined;
  const pages = root.urlset as TNode | undefined;
  const time = (node: TNode) => toDate(textOf(node.lastmod))?.getTime() ?? 0;
  return {
    sitemaps: list(index?.sitemap)
      .sort((a, b) => time(b) - time(a))
      .flatMap((node) => absolute(textOf(node.loc), url) ?? []),
    items: list(pages?.url).flatMap((page) => {
      const news = list(page['news:news'])[0];
      return toItem(textOf(page.loc), url, {
        published_at: toDate(
          textOf(news?.['news:publication_date']) ?? textOf(page.lastmod),
        ),
      });
    }),
  };
};
