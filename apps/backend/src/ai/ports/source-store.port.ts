import { TAiFeedState, TAiSource, TAiSourceHealth } from '../domain/ai.type';

export type TSourceStore = {
  // Switched on, terms read, not paused and not blocked; the most important ones first.
  listReady(now: Date): Promise<TAiSource[]>;
  saveOutcome(
    source_id: string,
    outcome: { health: TAiSourceHealth; feed_state?: TAiFeedState[] },
  ): Promise<void>;
};
