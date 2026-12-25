import AppQueryFind from '../../builder/app-query-find';
import { AiSource } from './ai-source.model';
import { TAiSource, TAiSourceDocument } from './ai-source.type';

export const create = async (
  data: Partial<TAiSource>,
): Promise<TAiSourceDocument> => await AiSource.create(data);

export const findById = async (
  id: string,
  filter: { is_deleted?: boolean } = {},
): Promise<TAiSourceDocument | null> =>
  await AiSource.findOne({ _id: id, ...filter });

export const findDetail = async (id: string) =>
  await AiSource.findById(id)
    .populate({ path: 'terms_reviewed.by', select: '_id name' })
    .select('-feed_state')
    .lean();

export const findPaginated = async (
  query: Record<string, unknown>,
  filter: Record<string, unknown>,
) =>
  await new AppQueryFind<TAiSourceDocument>(AiSource, query, filter)
    .search(['name', 'host'])
    .filter(['is_enabled'])
    .sort(['name', 'priority', 'created_at'])
    .paginate()
    .tap((q) => q.select('-feed_state').lean())
    .execute([
      { key: 'enabled', filter: { is_enabled: true } },
      {
        key: 'in_trouble',
        filter: { 'health.status': { $in: ['failing', 'blocked'] } },
      },
    ]);

export const updateById = async (
  id: string,
  fields: Record<string, unknown>,
  filter: Record<string, unknown> = {},
): Promise<TAiSourceDocument | null> =>
  await AiSource.findOneAndUpdate(
    { _id: id, ...filter },
    { $set: fields },
    { new: true, runValidators: true },
  );

export const deleteById = async (id: string): Promise<number> =>
  (await AiSource.deleteOne({ _id: id, is_deleted: true })).deletedCount;
