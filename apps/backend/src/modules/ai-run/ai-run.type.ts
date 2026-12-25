import { Document, Types } from 'mongoose';
import {
  TAiRunStatus,
  TAiRunTrigger,
  TAiSettings,
  TAiSourceResult,
} from '../../ai/domain/ai.type';

export type TAiRunLogLine = {
  at: Date;
  level: 'info' | 'warn' | 'error';
  message: string;
};

export type TAiRun = {
  _id?: Types.ObjectId;
  // '<local date>T<time>@<timezone>' or 'manual:<id>'; unique, so a slot runs once.
  slot_key: string;
  day_key: string;
  // Time of the day of a scheduled run.
  slot_time?: string;
  scheduled_at: Date;
  trigger: TAiRunTrigger;
  triggered_by?: Types.ObjectId | string;
  status: TAiRunStatus;
  // The graph node that is running.
  stage?: string | null;
  // The settings as they were when the run started.
  settings?: TAiSettings;
  graph_version?: number;
  // Only the worker that owns the lease may work on the run.
  lease?: { owner: string; until: Date } | null;
  // Set while a run collects: only one at a time.
  curation_lock?: boolean;
  resumes: number;
  cancel_requested_at?: Date | null;
  cancelled_by?: Types.ObjectId | string;
  started_at?: Date;
  finished_at?: Date;
  sources: TAiSourceResult[];
  error?: string;
  log: TAiRunLogLine[];
  expire_at: Date;
  created_at?: Date;
};

export type TAiRunDocument = TAiRun & Document<Types.ObjectId>;
