import AppQueryFind from '../../builder/app-query-find';
import { AiRun } from './ai-run.model';
import { TAiRun, TAiRunDocument } from './ai-run.type';

export const create = async (data: Partial<TAiRun>): Promise<TAiRunDocument> =>
  await AiRun.create(data);

export const findDetail = async (id: string) =>
  await AiRun.findById(id)
    .populate([
      { path: 'triggered_by', select: '_id name' },
      { path: 'cancelled_by', select: '_id name' },
    ])
    .select('-lease -curation_lock -expire_at')
    .lean();

export const findPaginated = async (query: Record<string, unknown>) =>
  await new AppQueryFind<TAiRunDocument>(AiRun, query)
    .populate({ path: 'triggered_by', select: '_id name' })
    .filter(['status', 'trigger', 'day_key'])
    .sort(['scheduled_at', 'created_at'])
    .paginate()
    .tap((q) =>
      q.select('-log -settings -lease -curation_lock -expire_at').lean(),
    )
    .execute();

export const countManualSince = async (since: Date): Promise<number> =>
  await AiRun.countDocuments({
    trigger: 'manual',
    created_at: { $gte: since },
  });

// A run that no worker has taken yet can be closed here; it holds nothing.
export const cancelQueued = async (
  id: string,
  cancelled_by: string,
): Promise<TAiRunDocument | null> =>
  await AiRun.findOneAndUpdate(
    { _id: id, status: 'queued' },
    { $set: { status: 'cancelled', finished_at: new Date(), cancelled_by } },
    { new: true },
  );

// The worker sees this between two items and closes the run.
export const requestCancel = async (
  id: string,
  cancelled_by: string,
): Promise<TAiRunDocument | null> =>
  await AiRun.findOneAndUpdate(
    { _id: id, status: 'running' },
    { $set: { cancel_requested_at: new Date(), cancelled_by } },
    { new: true },
  );
