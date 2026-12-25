import mongoose, { Query, Schema } from 'mongoose';
import { TAiSourceDocument } from './ai-source.type';

const list = { type: [String], default: [] };

const aiSourceSchema = new Schema<TAiSourceDocument>(
  {
    name: { type: String, required: true, trim: true },
    homepage_url: { type: String, required: true, trim: true },
    host: { type: String, required: true },
    feed_urls: list,
    sitemap_urls: list,
    listing_urls: list,
    allowed_hosts: list,
    selectors: {
      _id: false,
      type: {
        link: { type: String },
        title: { type: String },
        content: { type: String },
        published_at: { type: String },
        exclude: { type: [String], default: undefined },
      },
      default: undefined,
    },
    live_url_patterns: list,

    // 1 is fetched first.
    priority: { type: Number, min: 1, max: 5, default: 3 },
    // Times of the day this source is fetched; empty means in every run.
    schedule_slots: list,
    max_items_per_run: { type: Number, default: 20 },
    max_items_per_day: { type: Number, default: null },

    terms_reviewed: {
      _id: false,
      type: {
        by: { type: Schema.Types.ObjectId, ref: 'User' },
        at: { type: Date },
        note: { type: String },
      },
      default: null,
    },
    is_enabled: { type: Boolean, default: false },
    paused_until: { type: Date, default: null },

    health: {
      status: {
        type: String,
        enum: ['unchecked', 'ok', 'degraded', 'failing', 'blocked'],
        default: 'unchecked',
      },
      last_success_at: { type: Date },
      last_new_item_at: { type: Date },
      last_error_at: { type: Date },
      last_error: { type: String },
      consecutive_failures: { type: Number, default: 0 },
      consecutive_denials: { type: Number, default: 0 },
    },
    feed_state: {
      type: [
        {
          _id: false,
          url: { type: String, required: true },
          etag: { type: String },
          last_modified: { type: String },
        },
      ],
      default: [],
    },

    is_deleted: { type: Boolean, default: false },
    created_by: { type: Schema.Types.ObjectId, ref: 'User' },
    updated_by: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  {
    collection: 'ai_sources',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
);

// A deleted source does not block adding the outlet again.
aiSourceSchema.index(
  { host: 1 },
  { unique: true, partialFilterExpression: { is_deleted: false } },
);
aiSourceSchema.index({ is_enabled: 1, priority: 1 });

// Deleted sources are left out, unless a query asks for them.
aiSourceSchema.pre(/^find/, function (this: Query<unknown, unknown>, next) {
  if (this.getQuery().is_deleted === undefined) {
    this.where({ is_deleted: { $ne: true } });
  }
  next();
});

export const AiSource = mongoose.model<TAiSourceDocument>(
  'AiSource',
  aiSourceSchema,
);
