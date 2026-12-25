import { TAiSettings } from '../domain/ai.type';

export type TSettingStore = {
  read(): Promise<TAiSettings>;
  // Shows that the worker is alive. Returns the moment up to which slots are dealt with.
  beat(now: Date): Promise<Date | null>;
  // Never moves backwards.
  setLastTick(at: Date): Promise<void>;
};
