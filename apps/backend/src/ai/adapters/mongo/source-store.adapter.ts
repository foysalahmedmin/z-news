import { AiSource } from '../../../modules/ai-source/ai-source.model';
import { TSourceStore } from '../../ports/source-store.port';

export const createSourceStore = (): TSourceStore => ({
  async listReady(now) {
    const sources = await AiSource.find({
      is_enabled: true,
      'terms_reviewed.at': { $exists: true },
      'health.status': { $ne: 'blocked' },
      $or: [{ paused_until: null }, { paused_until: { $lte: now } }],
    }).sort({ priority: 1, name: 1 });
    return sources.map((source) => ({ ...source.toObject(), id: source.id }));
  },

  async saveOutcome(id, { health, feed_state }) {
    await AiSource.updateOne(
      { _id: id },
      { $set: { health, ...(feed_state && { feed_state }) } },
    );
  },
});
