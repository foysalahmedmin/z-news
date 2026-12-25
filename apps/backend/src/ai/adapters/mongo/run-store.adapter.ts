import { FilterQuery } from 'mongoose';
import { AiRun } from '../../../modules/ai-run/ai-run.model';
import { TAiRunDocument } from '../../../modules/ai-run/ai-run.type';
import { TAiRunRecord, TRunStore } from '../../ports/run-store.port';

const LOG_LINES = 500;

const isDuplicateKey = (error: unknown) =>
  (error as { code?: number })?.code === 11000;

const toRecord = (run: TAiRunDocument): TAiRunRecord => ({
  ...run.toObject(),
  id: run.id,
});

export const createRunStore = (owner: string): TRunStore => {
  const mine = (id: string): FilterQuery<TAiRunDocument> => ({
    _id: id,
    status: 'running',
    'lease.owner': owner,
  });

  const endFields = () => ({
    finished_at: new Date(),
    stage: null,
    lease: null,
  });

  // Closes one after another, so that each run is counted by one worker only.
  const closeAll = async (
    filter: FilterQuery<TAiRunDocument>,
    status: string,
  ): Promise<string[]> => {
    const closed: string[] = [];
    for (;;) {
      const run = await AiRun.findOneAndUpdate(filter, {
        $set: { ...endFields(), status },
        $unset: { curation_lock: 1 },
      });
      if (!run) return closed;
      closed.push(run.slot_key);
    }
  };

  return {
    async openSlot({ slot_key, day_key, time, at }, status) {
      try {
        await AiRun.create({
          slot_key,
          day_key,
          slot_time: time,
          scheduled_at: at,
          trigger: 'schedule',
          status,
          ...(status === 'missed' && { finished_at: new Date() }),
        });
        return true;
      } catch (error) {
        if (isDuplicateKey(error)) return false;
        throw error;
      }
    },

    async claim(now, until) {
      const lease = { owner, until };
      const abandoned = await AiRun.findOneAndUpdate(
        { status: 'running', 'lease.until': { $lte: now } },
        { $set: { lease }, $inc: { resumes: 1 } },
        { new: true, sort: { scheduled_at: 1 } },
      );
      if (abandoned) return toRecord(abandoned);
      try {
        const queued = await AiRun.findOneAndUpdate(
          { status: 'queued' },
          {
            $set: {
              status: 'running',
              curation_lock: true,
              started_at: now,
              lease,
            },
          },
          { new: true, sort: { scheduled_at: 1 } },
        );
        return queued && toRecord(queued);
      } catch (error) {
        // Another run holds the curation lock.
        if (isDuplicateKey(error)) return null;
        throw error;
      }
    },

    async renew(id, until) {
      const { matchedCount } = await AiRun.updateOne(mine(id), {
        $set: { 'lease.until': until },
      });
      return matchedCount === 1;
    },

    async release(id) {
      await AiRun.updateOne(mine(id), { $set: { 'lease.until': new Date() } });
    },

    async find(id) {
      const run = await AiRun.findById(id).select('-log');
      if (!run) throw new Error(`Run ${id} does not exist`);
      return toRecord(run);
    },

    async prepare(id, copy) {
      await AiRun.updateOne(
        { ...mine(id), settings: { $exists: false } },
        { $set: copy },
      );
    },

    async setStage(id, stage) {
      await AiRun.updateOne(mine(id), { $set: { stage } });
    },

    async addSourceResult(id, result) {
      await AiRun.updateOne(
        { ...mine(id), 'sources.source': { $ne: result.source } },
        { $push: { sources: result } },
      );
    },

    async log(id, level, message) {
      await AiRun.updateOne(
        { _id: id },
        {
          $push: {
            log: {
              $each: [{ at: new Date(), level, message }],
              $slice: -LOG_LINES,
            },
          },
        },
      );
    },

    async close(id, status, error) {
      const { matchedCount } = await AiRun.updateOne(mine(id), {
        $set: { ...endFields(), status, ...(error && { error }) },
        $unset: { curation_lock: 1 },
      });
      return matchedCount === 1;
    },

    missOverdue: (scheduled_before) =>
      closeAll(
        { status: 'queued', scheduled_at: { $lt: scheduled_before } },
        'missed',
      ),
    skipQueued: () => closeAll({ status: 'queued' }, 'skipped'),
    cancelAbandoned: (now) =>
      closeAll(
        { status: 'running', 'lease.until': { $lte: now } },
        'cancelled',
      ),
  };
};
