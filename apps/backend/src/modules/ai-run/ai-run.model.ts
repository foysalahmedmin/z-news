import mongoose, { Schema } from 'mongoose';
import { RUN_KEPT_MS } from './ai-run.constant';
import { TAiRunDocument } from './ai-run.type';

const aiRunSchema = new Schema<TAiRunDocument>(
  {
    slot_key: { type: String, required: true, unique: true },
    day_key: { type: String, required: true },
    slot_time: { type: String },
    scheduled_at: { type: Date, required: true },
    trigger: { type: String, enum: ['schedule', 'manual'], required: true },
    triggered_by: { type: Schema.Types.ObjectId, ref: 'User' },
    status: {
      type: String,
      enum: [
        'queued',
        'running',
        'completed',
        'partial',
        'failed',
        'cancelled',
        'missed',
        'skipped',
      ],
      default: 'queued',
    },
    stage: { type: String, default: null },
    settings: { type: Schema.Types.Mixed },
    graph_version: { type: Number },
    lease: {
      _id: false,
      type: { owner: { type: String }, until: { type: Date } },
      default: null,
    },
    curation_lock: { type: Boolean },
    resumes: { type: Number, default: 0 },
    cancel_requested_at: { type: Date, default: null },
    cancelled_by: { type: Schema.Types.ObjectId, ref: 'User' },
    started_at: { type: Date },
    finished_at: { type: Date },
    sources: {
      type: [
        {
          _id: false,
          source: { type: String, required: true },
          name: { type: String },
          status: { type: String, enum: ['ok', 'partial', 'failed'] },
          found: { type: Number, default: 0 },
          added: { type: Number, default: 0 },
          partial: { type: Number, default: 0 },
          duplicates: { type: Number, default: 0 },
          failed: { type: Number, default: 0 },
          error: { type: String },
          duration_ms: { type: Number, default: 0 },
        },
      ],
      default: [],
    },
    error: { type: String },
    log: {
      type: [
        {
          _id: false,
          at: { type: Date, required: true },
          level: { type: String, enum: ['info', 'warn', 'error'] },
          message: { type: String },
        },
      ],
      default: [],
    },
    expire_at: {
      type: Date,
      default: () => new Date(Date.now() + RUN_KEPT_MS),
    },
  },
  {
    collection: 'ai_runs',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
);

aiRunSchema.index({ status: 1, scheduled_at: 1 });
aiRunSchema.index({ created_at: -1 });
// One run collects at a time, however many workers there are.
aiRunSchema.index(
  { curation_lock: 1 },
  { unique: true, partialFilterExpression: { curation_lock: true } },
);
aiRunSchema.index({ expire_at: 1 }, { expireAfterSeconds: 0 });

export const AiRun = mongoose.model<TAiRunDocument>('AiRun', aiRunSchema);
