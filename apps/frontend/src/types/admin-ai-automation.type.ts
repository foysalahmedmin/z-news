import type { Response } from "./response.type";

// Mirrors apps/backend/src/ai/domain/ai.type.ts and the ai-* modules.

type TPerson = { _id: string; name?: string };

export type TAiSetting = {
  version: number;
  enabled: boolean;
  /** Set by the emergency stop until the feature is switched on again. */
  stop_requested_at?: string | null;
  schedule: {
    timezone: string;
    times: string[];
    grace_minutes: number;
    min_gap_minutes: number;
  };
  collector: {
    enabled: boolean;
    window_hours: number;
    max_parallel_hosts: number;
    min_request_gap_ms: number;
  };
  limits: { run_now_per_hour: number };
  updated_at?: string;
  worker: {
    is_online: boolean;
    heartbeat_at?: string | null;
    instance?: string | null;
  };
  next_runs: string[];
};

export type TAiSettingPayload = {
  enabled?: boolean;
  schedule?: Partial<TAiSetting["schedule"]>;
  collector?: Partial<TAiSetting["collector"]>;
  limits?: Partial<TAiSetting["limits"]>;
};

export type TAiSourceHealth =
  "unchecked" | "ok" | "degraded" | "failing" | "blocked";

/** Where an outlet lists its articles and how a page is read. */
export type TAiSourceConfig = {
  homepage_url: string;
  feed_urls: string[];
  sitemap_urls: string[];
  listing_urls: string[];
  allowed_hosts: string[];
  selectors?: {
    link?: string;
    title?: string;
    content?: string;
    published_at?: string;
    exclude?: string[];
  };
  live_url_patterns: string[];
};

export type TAiSource = TAiSourceConfig & {
  _id: string;
  name: string;
  host: string;
  priority: number;
  /** Times of the schedule it is read at; empty means every run. */
  schedule_slots: string[];
  max_items_per_run: number;
  max_items_per_day?: number | null;
  terms_reviewed?: { by?: TPerson | null; at: string; note: string } | null;
  is_enabled: boolean;
  paused_until?: string | null;
  health: {
    status: TAiSourceHealth;
    last_success_at?: string | null;
    last_new_item_at?: string | null;
    last_error_at?: string | null;
    last_error?: string | null;
    consecutive_failures: number;
    consecutive_denials: number;
  };
  created_at?: string;
  updated_at?: string;
};

export type TAiSourcePayload = Partial<
  TAiSourceConfig &
    Pick<
      TAiSource,
      | "name"
      | "priority"
      | "schedule_slots"
      | "max_items_per_run"
      | "max_items_per_day"
      | "is_enabled"
      | "paused_until"
    >
>;

export type TAiSourceTestResult = {
  found: number;
  errors: string[];
  items: {
    url: string;
    error?: string;
    article?: {
      title: string;
      lede: string;
      word_count: number;
      language: string;
      published_at?: string;
      content_kind: "article" | "live";
      content_status: "full" | "partial";
      extraction_method: "selectors" | "readability";
    };
  }[];
};

export type TAiCommand = {
  _id: string;
  status: "pending" | "claimed" | "done" | "failed" | "expired";
  result?: TAiSourceTestResult;
  error?: string;
};

export type TAiRunStatus =
  | "queued"
  | "running"
  | "completed"
  | "partial"
  | "failed"
  | "cancelled"
  | "missed"
  | "skipped";

export type TAiRunSource = {
  source: string;
  name: string;
  status: "ok" | "partial" | "failed";
  found: number;
  added: number;
  partial: number;
  duplicates: number;
  failed: number;
  error?: string;
  duration_ms: number;
};

export type TAiRun = {
  _id: string;
  trigger: "schedule" | "manual";
  triggered_by?: TPerson | null;
  cancelled_by?: TPerson | null;
  cancel_requested_at?: string | null;
  scheduled_at: string;
  status: TAiRunStatus;
  stage?: string | null;
  resumes: number;
  started_at?: string;
  finished_at?: string;
  sources: TAiRunSource[];
  error?: string;
  /** Only on a single run. */
  log?: { at: string; level: "info" | "warn" | "error"; message: string }[];
};

export type TAiAuditEntity = "ai-setting" | "ai-source" | "ai-run";

export type TAiAuditLog = {
  _id: string;
  actor?: TPerson | null;
  actor_role?: string;
  action: string;
  entity_type: TAiAuditEntity;
  entity_id: string;
  changes?: { field: string; before: unknown; after: unknown }[];
  reason?: string;
  ip?: string;
  created_at: string;
};

export type TAiSettingResponse = Response<TAiSetting>;
export type TAiSourceResponse = Response<TAiSource>;
export type TAiSourcesResponse = Response<TAiSource[]>;
export type TAiCommandResponse = Response<TAiCommand>;
export type TAiRunResponse = Response<TAiRun>;
export type TAiRunsResponse = Response<TAiRun[]>;
export type TAiAuditLogsResponse = Response<TAiAuditLog[]>;
