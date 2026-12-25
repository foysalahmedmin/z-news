import mongoose, { Schema } from 'mongoose';
import { TAiCommandDocument } from './ai-command.type';

const KEPT_MS = 30 * 24 * 60 * 60 * 1000;

const aiCommandSchema = new Schema<TAiCommandDocument>(
  {
    type: { type: String, enum: ['source.test'], required: true },
    payload: { type: Schema.Types.Mixed, required: true },
    status: {
      type: String,
      enum: ['pending', 'claimed', 'done', 'failed', 'expired'],
      default: 'pending',
    },
    // The claim is a lease: when the worker dies, another one takes over after it ends.
    claimed_by: { type: String, default: null },
    claimed_until: { type: Date, default: null },
    attempts: { type: Number, default: 0 },
    requested_by: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    finished_at: { type: Date },
    result: { type: Schema.Types.Mixed },
    error: { type: String },
    expire_at: { type: Date, default: () => new Date(Date.now() + KEPT_MS) },
  },
  {
    collection: 'ai_commands',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
);

aiCommandSchema.index({ status: 1, created_at: 1 });
aiCommandSchema.index({ expire_at: 1 }, { expireAfterSeconds: 0 });

export const AiCommand = mongoose.model<TAiCommandDocument>(
  'AiCommand',
  aiCommandSchema,
);
