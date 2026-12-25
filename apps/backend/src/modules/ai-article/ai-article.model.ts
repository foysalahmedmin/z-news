import mongoose, { Schema } from 'mongoose';
import { TAiArticleDocument } from './ai-article.type';

// Raw outlet texts for internal use only. They are never shown to readers and are removed
// by the TTL index on expire_at.
const aiArticleSchema = new Schema<TAiArticleDocument>(
  {
    source: { type: Schema.Types.ObjectId, ref: 'AiSource', required: true },
    run: { type: Schema.Types.ObjectId, ref: 'AiRun', required: true },
    url: { type: String, required: true },
    canonical_url: { type: String, required: true },
    url_hash: { type: String, required: true, unique: true },
    alias_hashes: { type: [String], default: [] },
    title: { type: String, required: true },
    lede: { type: String },
    body_text: { type: String },
    word_count: { type: Number, default: 0 },
    language: { type: String },
    byline: { type: String },
    // A reference for editors; the picture is not copied.
    image_url: { type: String },
    category_hint: { type: String },
    content_kind: {
      type: String,
      enum: ['article', 'live'],
      default: 'article',
    },
    content_status: {
      type: String,
      enum: ['full', 'partial', 'failed'],
      required: true,
    },
    extraction_method: { type: String, enum: ['selectors', 'readability'] },
    published_at: { type: Date, required: true },
    is_published_at_guessed: { type: Boolean, default: false },
    fetched_at: { type: Date, required: true },
    day_key: { type: String, required: true },
    expire_at: { type: Date, required: true },
  },
  {
    collection: 'ai_articles',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
);

aiArticleSchema.index({ alias_hashes: 1 });
aiArticleSchema.index({ source: 1, day_key: 1 });
aiArticleSchema.index({ run: 1 });
aiArticleSchema.index({ expire_at: 1 }, { expireAfterSeconds: 0 });

export const AiArticle = mongoose.model<TAiArticleDocument>(
  'AiArticle',
  aiArticleSchema,
);
