import { AiCommand } from '../../../modules/ai-command/ai-command.model';
import { TCommandQueue } from '../../ports/command-queue.port';

const MAX_ATTEMPTS = 3;

export const createCommandQueue = (owner: string): TCommandQueue => {
  const endFields = () => ({ finished_at: new Date(), claimed_until: null });

  return {
    async claim(now, claimed_until) {
      const given_up = { status: 'claimed', claimed_until: { $lte: now } };
      await AiCommand.updateMany(
        { ...given_up, attempts: { $gte: MAX_ATTEMPTS } },
        {
          $set: {
            ...endFields(),
            status: 'failed',
            error: 'The worker stopped before it was done',
          },
        },
      );
      const command = await AiCommand.findOneAndUpdate(
        { $or: [{ status: 'pending' }, given_up] },
        {
          $set: { status: 'claimed', claimed_by: owner, claimed_until },
          $inc: { attempts: 1 },
        },
        { new: true, sort: { created_at: 1 } },
      );
      return (
        command && {
          id: command.id,
          type: command.type,
          payload: command.payload,
        }
      );
    },

    async finish(id, outcome) {
      await AiCommand.updateOne(
        { _id: id, status: 'claimed', claimed_by: owner },
        {
          $set: {
            ...endFields(),
            ...outcome,
            status: 'error' in outcome ? 'failed' : 'done',
          },
        },
      );
    },

    async expire(requested_before) {
      await AiCommand.updateMany(
        { status: 'pending', created_at: { $lt: requested_before } },
        { $set: { ...endFields(), status: 'expired' } },
      );
    },
  };
};
