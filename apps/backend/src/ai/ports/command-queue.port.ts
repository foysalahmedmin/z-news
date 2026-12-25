import { TAiSourceConfig } from '../domain/ai.type';

export type TAiCommandRecord = {
  id: string;
  type: 'source.test';
  payload: TAiSourceConfig;
};

export type TCommandQueue = {
  claim(now: Date, lease_until: Date): Promise<TAiCommandRecord | null>;
  finish(
    id: string,
    outcome: { result: unknown } | { error: string },
  ): Promise<void>;
  // Closes requests made before the given time that no worker has taken.
  expire(requested_before: Date): Promise<void>;
};
