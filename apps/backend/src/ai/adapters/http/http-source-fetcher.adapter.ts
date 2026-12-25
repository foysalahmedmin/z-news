import {
  TAiFeedState,
  TAiListedItem,
  TAiListing,
  TAiSourceConfig,
} from '../../domain/ai.type';
import { AiFetchError } from '../../domain/fetch-error';
import { isAllowedHost } from '../../domain/url.util';
import { TSourceFetcher } from '../../ports/source-fetcher.port';
import { extractArticle, withDocument } from './article-extractor';
import { parseFeed, parseSitemap } from './listing-parser';
import { TPage, TPoliteClient } from './polite-client';

// A sitemap index can list years of archives; the newest ones hold today's news.
const MAX_NESTED_SITEMAPS = 3;

const linksOf = (
  { text, url }: TPage,
  { selectors, allowed_hosts }: TAiSourceConfig,
): TAiListedItem[] =>
  withDocument(text, url, (document) =>
    [...document.querySelectorAll(selectors?.link || 'a[href]')].flatMap(
      (link) => {
        const href = link.getAttribute('href');
        if (!href || !URL.canParse(href, url)) return [];
        const address = new URL(href, url);
        return /^https?:$/.test(address.protocol) &&
          isAllowedHost(address.href, allowed_hosts)
          ? [{ url: address.href }]
          : [];
      },
    ),
  );

export const createHttpSourceFetcher = (
  client: TPoliteClient,
): TSourceFetcher => ({
  async list(source, { min_request_gap_ms, feed_state = [], signal }) {
    const options = { min_request_gap_ms, signal };
    const listing: TAiListing = { items: [], feed_state: [], errors: [] };
    let failure: unknown;

    // One broken address must not hide the others.
    const each = async (
      urls: string[],
      read: (url: string) => Promise<TAiListedItem[]>,
    ) => {
      let reached = false;
      for (const url of urls) {
        try {
          listing.items.push(...(await read(url)));
          reached = true;
        } catch (error) {
          if (!(error instanceof AiFetchError)) throw error;
          failure = error;
          listing.errors.push(error.message);
        }
      }
      return reached;
    };

    const readFeed = async (url: string) => {
      const known = feed_state.find((state) => state.url === url);
      const page = await client.getPage(url, {
        ...options,
        headers: {
          ...(known?.etag && { 'if-none-match': known.etag }),
          ...(known?.last_modified && {
            'if-modified-since': known.last_modified,
          }),
        },
      });
      if (page.not_modified) {
        listing.feed_state.push(known as TAiFeedState);
        return [];
      }
      const items = parseFeed(page.text, page.url);
      const { etag, last_modified } = page;
      listing.feed_state.push({ url, etag, last_modified });
      return items;
    };

    const readSitemap = async (url: string): Promise<TAiListedItem[]> => {
      const page = await client.getPage(url, options);
      const { items, sitemaps } = parseSitemap(page.text, page.url);
      for (const nested of sitemaps.slice(0, MAX_NESTED_SITEMAPS)) {
        const inner = await client.getPage(nested, options);
        items.push(...parseSitemap(inner.text, inner.url).items);
      }
      return items;
    };

    const readLinks = async (url: string) =>
      linksOf(await client.getPage(url, options), source);

    const reached =
      (await each(source.feed_urls, readFeed)) ||
      (await each(source.sitemap_urls, readSitemap)) ||
      (await each(source.listing_urls, readLinks));
    if (!reached) {
      throw (
        failure ??
        new AiFetchError('unusable', 'No feed, sitemap or listing page is set')
      );
    }
    return listing;
  },

  async fetchArticle(url, source, options) {
    const page = await client.getPage(url, {
      ...options,
      assertUrl: (address) => {
        if (!isAllowedHost(address, source.allowed_hosts)) {
          throw new AiFetchError(
            'refused-address',
            `Outside the outlet's own hosts: ${address}`,
          );
        }
      },
    });
    return extractArticle(page.text, page.url, source);
  },
});
