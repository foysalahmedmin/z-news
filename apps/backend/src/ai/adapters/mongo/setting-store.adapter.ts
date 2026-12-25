import {
  AiSetting,
  AiWorkerState,
} from '../../../modules/ai-setting/ai-setting.model';
import { TSettingStore } from '../../ports/setting-store.port';

const GLOBAL = { key: 'global' } as const;
const WORKER = { key: 'worker' } as const;

export const createSettingStore = (instance: string): TSettingStore => ({
  async read() {
    // A plain copy, because runs keep it.
    const { version, enabled, stop_requested_at, schedule, collector, limits } =
      ((await AiSetting.findOne(GLOBAL)) ?? new AiSetting(GLOBAL)).toObject();
    return { version, enabled, stop_requested_at, schedule, collector, limits };
  },

  async beat(now) {
    const state = await AiWorkerState.findOneAndUpdate(
      WORKER,
      { $set: { instance, heartbeat_at: now } },
      { upsert: true, new: true },
    );
    return state.last_tick_at ?? null;
  },

  async setLastTick(at) {
    await AiWorkerState.updateOne(WORKER, { $max: { last_tick_at: at } });
  },
});
