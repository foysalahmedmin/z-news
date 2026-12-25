import { Document, Types } from 'mongoose';
import { TAiSettings } from '../../ai/domain/ai.type';

export type TAiSettingDocument = TAiSettings &
  Document<Types.ObjectId> & {
    key: 'global';
    updated_by?: Types.ObjectId | string;
    updated_at?: Date;
  };

// What the worker writes about itself, kept apart so that a heartbeat never touches the
// settings or their version.
export type TAiWorkerState = {
  key: 'worker';
  instance?: string;
  app_version?: string;
  heartbeat_at?: Date;
  // Slots up to this moment have been dealt with.
  last_tick_at?: Date;
};

export type TAiWorkerStateDocument = TAiWorkerState & Document<Types.ObjectId>;

export type TAiSettingPayload = {
  enabled?: boolean;
  schedule?: Partial<TAiSettings['schedule']>;
  collector?: Partial<TAiSettings['collector']>;
  limits?: Partial<TAiSettings['limits']>;
};
