/**
 * NewsHeadline Repository
 *
 * Handles ALL direct database interactions for the NewsHeadline module.
 */

import AppQueryFind from '../../builder/app-query-find';
import { NewsHeadline } from './news-headline.model';
import { TNewsHeadline, TNewsHeadlineDocument } from './news-headline.type';

// ─── Create ───────────────────────────────────────────────────────────────────

// An article has one entry here: the one removed earlier would block it.
const free = async (news?: TNewsHeadline['news']) => {
  if (news) await NewsHeadline.deleteOne({ news, is_deleted: true });
};

export const create = async (
  data: Partial<TNewsHeadline>,
): Promise<TNewsHeadline> => {
  await free(data.news);
  const result = await NewsHeadline.create(data);
  return result.toObject();
};

// ─── Find One ────────────────────────────────────────────────────────────────

export const findById = async (
  id: string,
  filter: Record<string, unknown> = {},
): Promise<TNewsHeadlineDocument | null> => {
  return await NewsHeadline.findOne({ _id: id, ...filter }).populate([
    { path: 'news', select: '_id title slug' },
  ]);
};

export const findByIdLean = async (
  id: string,
  filter: Record<string, unknown> = {},
): Promise<TNewsHeadline | null> => {
  return await NewsHeadline.findOne({ _id: id, ...filter }).lean();
};

// ─── Find Many ────────────────────────────────────────────────────────────────

export const findManyByIds = async (
  ids: string[],
  filter: Record<string, unknown> = {},
): Promise<TNewsHeadline[]> => {
  return await NewsHeadline.find({ _id: { $in: ids }, ...filter }).lean();
};

export const findNewsIds = async (filter: Record<string, unknown>) =>
  await NewsHeadline.distinct('news', { ...filter, is_deleted: { $ne: true } });

// ─── Paginated Lists ─────────────────────────────────────────────────────────

export const findPaginated = async (
  query: Record<string, unknown>,
  filterOverride: Record<string, unknown> = {},
  isPublic = false,
): Promise<{
  data: TNewsHeadline[];
  meta: { total: number; page: number; limit: number; total_pages: number };
}> => {
  const NewsQuery = new AppQueryFind(NewsHeadline, query, filterOverride)
    .populate([{ path: 'news', select: '_id title slug' }])
    // Public lists only accept these filter/sort params.
    .filter(isPublic ? ['news'] : undefined)
    .sort(isPublic ? ['published_at', 'created_at'] : undefined)
    .paginate()
    .fields()
    .tap((q) => q.lean());

  return await NewsQuery.execute();
};

// ─── Update ───────────────────────────────────────────────────────────────────

export const updateById = async (
  id: string,
  payload: Partial<TNewsHeadline>,
  filter: Record<string, unknown> = {},
): Promise<TNewsHeadlineDocument | null> => {
  await free(payload.news);
  return await NewsHeadline.findOneAndUpdate({ _id: id, ...filter }, payload, {
    new: true,
    runValidators: true,
  });
};

export const updateManyByIds = async (
  ids: string[],
  payload: Partial<TNewsHeadline>,
): Promise<{ modifiedCount: number }> => {
  return await NewsHeadline.updateMany({ _id: { $in: ids } }, { ...payload });
};

export const restoreById = async (
  id: string,
  filter: Record<string, unknown> = {},
): Promise<TNewsHeadlineDocument | null> => {
  return await NewsHeadline.findOneAndUpdate(
    { _id: id, is_deleted: true, ...filter },
    { is_deleted: false },
    { new: true },
  );
};

export const restoreManyByIds = async (
  ids: string[],
  filter: Record<string, unknown> = {},
): Promise<{ modifiedCount: number }> => {
  return await NewsHeadline.updateMany(
    { _id: { $in: ids }, is_deleted: true, ...filter },
    { is_deleted: false },
  );
};

// ─── Delete ───────────────────────────────────────────────────────────────────

export const softDeleteManyByIds = async (ids: string[]): Promise<void> => {
  await NewsHeadline.updateMany({ _id: { $in: ids } }, { is_deleted: true });
};

export const hardDeleteById = async (id: string): Promise<void> => {
  await NewsHeadline.findByIdAndDelete(id);
};

export const hardDeleteManyByIds = async (ids: string[]): Promise<void> => {
  await NewsHeadline.deleteMany({ _id: { $in: ids } });
};
