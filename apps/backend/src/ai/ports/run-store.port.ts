import { TAiRunStatus, TAiSettings, TAiSourceResult } from '../domain/ai.type';
import { TAiSlot } from '../domain/slot.util';

export type TAiRunRecord = {
  id: string;
  slot_key: string;
  day_key: string;
  slot_time?: string;
  status: TAiRunStatus;
  settings?: TAiSettings;
  graph_version?: number;
  resumes: number;
  cancel_requested_at?: Date | null;
  sources: TAiSourceResult[];
};

export type TAiEndStatus = Exclude<TAiRunStatus, 'queued' | 'running'>;

// One store per worker process. Everything that changes a running run does so only while
// this worker holds the run's lease, so a worker that was cut off cannot disturb the next one.
export type TRunStore = {
  // False when the slot has a run already.
  openSlot(slot: TAiSlot, status: 'queued' | 'missed'): Promise<boolean>;

  // Takes over a run whose worker is gone, else starts the oldest queued one. Null when
  // there is nothing to do or another run is still collecting.
  claim(now: Date, lease_until: Date): Promise<TAiRunRecord | null>;
  renew(id: string, lease_until: Date): Promise<boolean>;
  // Gives the run back, so that another worker can go on with it at once.
  release(id: string): Promise<void>;

  find(id: string): Promise<TAiRunRecord>;
  // Keeps the settings of the first start.
  prepare(
    id: string,
    copy: { settings: TAiSettings; graph_version: number },
  ): Promise<void>;
  setStage(id: string, stage: string): Promise<void>;
  addSourceResult(id: string, result: TAiSourceResult): Promise<void>;
  log(
    id: string,
    level: 'info' | 'warn' | 'error',
    message: string,
  ): Promise<void>;
  // False when the run has ended already or belongs to another worker.
  close(id: string, status: TAiEndStatus, error?: string): Promise<boolean>;

  // Runs that nobody works on. Each call returns the slot keys it closed.
  missOverdue(scheduled_before: Date): Promise<string[]>;
  skipQueued(): Promise<string[]>;
  cancelAbandoned(now: Date): Promise<string[]>;
};
