import { TAiSourceConfig } from '../../domain/ai.type';
import { isAllowedHost } from '../../domain/url.util';
import { TSourceFetcher } from '../../ports/source-fetcher.port';

const MAX_ITEMS = 5;
// Enough for some articles of an outlet that asks for ten seconds between two requests.
const LIMIT_MS = 45 * 1000;
const REQUEST_GAP_MS = 1000;

// Shows an admin what the Collector would read with these settings. Nothing is stored.
export const createSourceTestService =
  ({ fetcher }: { fetcher: TSourceFetcher }) =>
  async (source: TAiSourceConfig, signal: AbortSignal) => {
    const options = {
      min_request_gap_ms: REQUEST_GAP_MS,
      signal: AbortSignal.any([signal, AbortSignal.timeout(LIMIT_MS)]),
    };
    const reason = (error: unknown) => {
      signal.throwIfAborted();
      if (options.signal.aborted)
        return `Not finished within ${LIMIT_MS / 1000} seconds`;
      return error instanceof Error ? error.message : String(error);
    };

    let listing;
    try {
      listing = await fetcher.list(source, options);
    } catch (error) {
      throw new Error(reason(error), { cause: error });
    }
    const urls = [...new Set(listing.items.map(({ url }) => url))].filter(
      (url) => isAllowedHost(url, source.allowed_hosts),
    );

    const items = [];
    for (const url of urls.slice(0, MAX_ITEMS)) {
      try {
        const {
          title,
          lede,
          word_count,
          language,
          published_at,
          content_kind,
          content_status,
          extraction_method,
        } = await fetcher.fetchArticle(url, source, options);
        items.push({
          url,
          article: {
            title,
            lede,
            word_count,
            language,
            published_at,
            content_kind,
            content_status,
            extraction_method,
          },
        });
      } catch (error) {
        // Time is over: what was read is enough to judge the settings.
        if (options.signal.aborted && items.length) break;
        items.push({ url, error: reason(error) });
      }
    }
    return { found: urls.length, errors: listing.errors, items };
  };
