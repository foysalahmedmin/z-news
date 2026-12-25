// Plain types shared by the AI worker and the ai-* modules. No I/O, no Mongoose.

export type TAiRunTrigger = 'schedule' | 'manual';

export type TAiRunStatus =
  | 'queued'
  | 'running'
  | 'completed'
  | 'partial'
  | 'failed'
  | 'cancelled'
  | 'missed'
  | 'skipped';

export type TAiSourceHealthStatus =
  'unchecked' | 'ok' | 'degraded' | 'failing' | 'blocked';

export type TAiSourceHealth = {
  status: TAiSourceHealthStatus;
  last_success_at?: Date | null;
  last_new_item_at?: Date | null;
  last_error_at?: Date | null;
  last_error?: string | null;
  consecutive_failures: number;
  consecutive_denials: number;
};

export type TAiSourceSelectors = {
  link?: string;
  title?: string;
  content?: string;
  published_at?: string;
  exclude?: string[];
};

// What the fetcher needs to know about an outlet.
export type TAiSourceConfig = {
  homepage_url: string;
  feed_urls: string[];
  sitemap_urls: string[];
  listing_urls: string[];
  allowed_hosts: string[];
  selectors?: TAiSourceSelectors;
  live_url_patterns: string[];
};

export type TAiFeedState = {
  url: string;
  etag?: string;
  last_modified?: string;
};

export type TAiSource = TAiSourceConfig & {
  id: string;
  name: string;
  priority: number;
  schedule_slots: string[];
  max_items_per_run: number;
  max_items_per_day?: number | null;
  health: TAiSourceHealth;
  feed_state: TAiFeedState[];
};

export type TAiListedItem = {
  url: string;
  published_at?: Date;
  category_hint?: string;
};

export type TAiListing = {
  items: TAiListedItem[];
  feed_state: TAiFeedState[];
  errors: string[];
};

export type TAiContentStatus = 'full' | 'partial';

export type TAiExtractedArticle = {
  // Address after redirects, and the page's own canonical address.
  url: string;
  canonical_url: string;
  title: string;
  lede: string;
  body_text: string;
  word_count: number;
  language: string;
  byline?: string;
  image_url?: string;
  published_at?: Date;
  content_kind: 'article' | 'live';
  content_status: TAiContentStatus;
  extraction_method: 'selectors' | 'readability';
};

// An article as it is stored: what the page said plus where it came from.
export type TAiNewArticle = Omit<TAiExtractedArticle, 'published_at'> & {
  source: string;
  run: string;
  url_hash: string;
  alias_hashes: string[];
  category_hint?: string;
  published_at: Date;
  is_published_at_guessed: boolean;
  fetched_at: Date;
  day_key: string;
};

export type TAiSourceResult = {
  source: string;
  name: string;
  status: 'ok' | 'partial' | 'failed';
  found: number;
  added: number;
  partial: number;
  duplicates: number;
  failed: number;
  error?: string;
  duration_ms: number;
};

export type TAiSchedule = {
  timezone: string;
  times: string[];
  grace_minutes: number;
  min_gap_minutes: number;
};

export type TAiCollectorSettings = {
  enabled: boolean;
  window_hours: number;
  max_parallel_hosts: number;
  min_request_gap_ms: number;
};

export type TAiSettings = {
  version: number;
  enabled: boolean;
  stop_requested_at?: Date | null;
  schedule: TAiSchedule;
  collector: TAiCollectorSettings;
  limits: { run_now_per_hour: number };
};
