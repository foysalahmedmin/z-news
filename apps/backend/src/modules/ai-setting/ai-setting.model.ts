import mongoose, { Schema } from 'mongoose';
import { TAiSettingDocument, TAiWorkerStateDocument } from './ai-setting.type';

const options = {
  collection: 'ai_settings',
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
};

// The defaults here are the settings of a fresh install.
const aiSettingSchema = new Schema<TAiSettingDocument>(
  {
    key: { type: String, enum: ['global'], required: true, unique: true },
    version: { type: Number, default: 1 },
    enabled: { type: Boolean, default: false },
    stop_requested_at: { type: Date, default: null },
    schedule: {
      timezone: { type: String, default: 'Asia/Dhaka' },
      times: { type: [String], default: ['00:00', '12:00'] },
      grace_minutes: { type: Number, default: 30 },
      min_gap_minutes: { type: Number, default: 60 },
    },
    collector: {
      enabled: { type: Boolean, default: true },
      window_hours: { type: Number, default: 24 },
      max_parallel_hosts: { type: Number, default: 5 },
      min_request_gap_ms: { type: Number, default: 2000 },
    },
    limits: {
      run_now_per_hour: { type: Number, default: 4 },
    },
    updated_by: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  options,
);

const aiWorkerStateSchema = new Schema<TAiWorkerStateDocument>(
  {
    key: { type: String, enum: ['worker'], required: true },
    instance: { type: String },
    app_version: { type: String },
    heartbeat_at: { type: Date },
    last_tick_at: { type: Date },
  },
  { ...options, timestamps: false },
);

export const AiSetting = mongoose.model<TAiSettingDocument>(
  'AiSetting',
  aiSettingSchema,
);

export const AiWorkerState = mongoose.model<TAiWorkerStateDocument>(
  'AiWorkerState',
  aiWorkerStateSchema,
);
