import { Document, Types } from 'mongoose';
import { TAiSource as TSource } from '../../ai/domain/ai.type';

export type TAiSource = Omit<TSource, 'id'> & {
  // The homepage's host without www, one source each.
  host: string;
  // Someone read the outlet's terms and robots.txt. Required before the source is enabled.
  terms_reviewed?: {
    by: Types.ObjectId | string;
    at: Date;
    note: string;
  } | null;
  is_enabled: boolean;
  paused_until?: Date | null;
  is_deleted: boolean;
  created_by?: Types.ObjectId | string;
  updated_by?: Types.ObjectId | string;
};

export type TAiSourceDocument = TAiSource & Document<Types.ObjectId>;

export type TAiSourcePayload = Partial<
  Pick<
    TAiSource,
    | 'name'
    | 'homepage_url'
    | 'feed_urls'
    | 'sitemap_urls'
    | 'listing_urls'
    | 'allowed_hosts'
    | 'selectors'
    | 'live_url_patterns'
    | 'priority'
    | 'schedule_slots'
    | 'max_items_per_run'
    | 'max_items_per_day'
    | 'is_enabled'
    | 'paused_until'
  >
>;
