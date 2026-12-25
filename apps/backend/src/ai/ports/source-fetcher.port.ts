import {
  TAiExtractedArticle,
  TAiFeedState,
  TAiListing,
  TAiSourceConfig,
} from '../domain/ai.type';

// Both calls respect robots.txt and rate limits, refuse private addresses and throw
// AiFetchError when a page cannot be used.
export type TSourceFetcher = {
  // Newest articles the outlet lists: feeds, else sitemaps, else listing pages.
  list(
    source: TAiSourceConfig,
    options: {
      min_request_gap_ms: number;
      feed_state?: TAiFeedState[];
      signal: AbortSignal;
    },
  ): Promise<TAiListing>;

  fetchArticle(
    url: string,
    source: TAiSourceConfig,
    options: { min_request_gap_ms: number; signal: AbortSignal },
  ): Promise<TAiExtractedArticle>;
};
