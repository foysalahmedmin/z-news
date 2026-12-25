import mongoose, { Schema } from 'mongoose';
import { TAiAuditLogDocument } from './ai-audit-log.type';

// Append-only: entries are never changed or removed.
const aiAuditLogSchema = new Schema<TAiAuditLogDocument>(
  {
    actor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    actor_role: { type: String },
    action: { type: String, required: true },
    entity_type: { type: String, required: true },
    entity_id: { type: String, required: true },
    changes: {
      type: [
        {
          _id: false,
          field: { type: String, required: true },
          before: { type: Schema.Types.Mixed },
          after: { type: Schema.Types.Mixed },
        },
      ],
      default: undefined,
    },
    reason: { type: String },
    ip: { type: String },
  },
  {
    collection: 'ai_audit_logs',
    timestamps: { createdAt: 'created_at', updatedAt: false },
  },
);

aiAuditLogSchema.index({ entity_type: 1, entity_id: 1, created_at: -1 });
aiAuditLogSchema.index({ actor: 1, created_at: -1 });
aiAuditLogSchema.index({ created_at: -1 });

export const AiAuditLog = mongoose.model<TAiAuditLogDocument>(
  'AiAuditLog',
  aiAuditLogSchema,
);
