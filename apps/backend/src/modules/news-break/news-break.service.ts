import httpStatus from 'http-status';
import AppError from '../../builder/app-error';
import { TJwtPayload } from '../../types/jsonwebtoken.type';
import {
  generateCacheKey,
  invalidateCacheByPattern,
  withCache,
} from '../../utils/cache.utils';
import { limitStatus, NEWS_PUBLISH_ROLES } from '../news/news.policy';
import * as NewsRepository from '../news/news.repository';
import * as NewsBreakRepository from './news-break.repository';
import { TNewsBreak } from './news-break.type';

const CACHE_PREFIX = 'news-break';
const CACHE_TTL = 1800; // 30 minutes

// An author works with the entries of their own articles only.
const own = async (user: TJwtPayload) => ({
  news: { $in: await NewsRepository.findIdsByAuthor(user._id) },
});

const assertMayUse = async (user: TJwtPayload, news: unknown) => {
  if (NEWS_PUBLISH_ROLES.includes(user.role!)) return;
  const article = await NewsRepository.findOneLean({
    _id: news,
    author: user._id,
  });
  if (!article) throw new AppError(httpStatus.NOT_FOUND, 'News not found');
};

export const createNewsBreak = async (
  user: TJwtPayload,
  payload: TNewsBreak,
): Promise<TNewsBreak> => {
  if (!user?._id) {
    throw new AppError(httpStatus.NOT_FOUND, 'User not found');
  }

  await assertMayUse(user, payload.news);
  const result = await NewsBreakRepository.create(limitStatus(user, payload));
  await invalidateCacheByPattern(`${CACHE_PREFIX}:*`);
  return result;
};

export const getSelfNewsBreak = async (
  user: TJwtPayload,
  id: string,
): Promise<TNewsBreak> => {
  return await withCache(
    generateCacheKey(CACHE_PREFIX, ['self', user._id, id]),
    CACHE_TTL,
    async () => {
      const result = await NewsBreakRepository.findByIdLean(
        id,
        await own(user),
      );
      if (!result) {
        throw new AppError(httpStatus.NOT_FOUND, 'News-Break not found');
      }
      return result;
    },
  );
};

export const getNewsBreak = async (id: string): Promise<TNewsBreak> => {
  return await withCache(
    generateCacheKey(CACHE_PREFIX, ['id', id]),
    CACHE_TTL,
    async () => {
      const result = await NewsBreakRepository.findByIdLean(id);
      if (!result) {
        throw new AppError(httpStatus.NOT_FOUND, 'News-Break not found');
      }
      return result;
    },
  );
};

export const getPublicNewsBreaks = async (
  query: Record<string, unknown>,
): Promise<{
  data: TNewsBreak[];
  meta: { total: number; page: number; limit: number };
}> => {
  const cacheKey = generateCacheKey(CACHE_PREFIX, ['public', 'list', query]);
  return await withCache(cacheKey, CACHE_TTL, async () => {
    const { date: q_date, ...rest } = query || {};

    const date = q_date ? new Date(q_date as string) : new Date();

    const filter = {
      published_at: { $lte: date },
      $or: [{ expired_at: null }, { expired_at: { $gte: date } }],
      status: 'published',
    };

    // Not every entry has an article a reader can open: it may be deleted, or
    // still wait for review.
    const news = await NewsRepository.findPublishedIds(
      await NewsBreakRepository.findNewsIds(filter),
    );

    const result = await NewsBreakRepository.findPaginated(
      rest,
      { ...filter, $and: [{ news: { $in: news } }] },
      true,
    );
    return result;
  });
};

export const getSelfNewsBreaks = async (
  user: TJwtPayload,
  query: Record<string, unknown>,
): Promise<{
  data: TNewsBreak[];
  meta: { total: number; page: number; limit: number };
}> => {
  const cacheKey = generateCacheKey(CACHE_PREFIX, [
    'self',
    user._id,
    'list',
    query,
  ]);
  return await withCache(cacheKey, CACHE_TTL, async () => {
    const result = await NewsBreakRepository.findPaginated(
      query,
      await own(user),
    );
    return result;
  });
};

export const getNewsBreaks = async (
  query: Record<string, unknown>,
): Promise<{
  data: TNewsBreak[];
  meta: { total: number; page: number; limit: number };
}> => {
  const cacheKey = generateCacheKey(CACHE_PREFIX, ['admin', 'list', query]);
  return await withCache(cacheKey, CACHE_TTL, async () => {
    const result = await NewsBreakRepository.findPaginated(query);
    return result;
  });
};

export const updateSelfNewsBreak = async (
  user: TJwtPayload,
  id: string,
  payload: Partial<TNewsBreak>,
): Promise<TNewsBreak> => {
  if (payload.news) await assertMayUse(user, payload.news);
  const result = await NewsBreakRepository.updateById(
    id,
    limitStatus(user, payload),
    await own(user),
  );
  if (!result) {
    throw new AppError(httpStatus.NOT_FOUND, 'News-Break not found');
  }

  await invalidateCacheByPattern(`${CACHE_PREFIX}:*`);
  return result.toObject();
};

export const updateNewsBreak = async (
  id: string,
  payload: Partial<TNewsBreak>,
): Promise<TNewsBreak> => {
  const result = await NewsBreakRepository.updateById(id, payload);
  if (!result) {
    throw new AppError(httpStatus.NOT_FOUND, 'News-Break not found');
  }

  await invalidateCacheByPattern(`${CACHE_PREFIX}:*`);
  return result.toObject();
};

export const updateSelfNewsBreaks = async (
  user: TJwtPayload,
  ids: string[],
  payload: Partial<Pick<TNewsBreak, 'status'>>,
): Promise<{
  count: number;
  not_found_ids: string[];
}> => {
  const newsBreaks = await NewsBreakRepository.findManyByIds(
    ids,
    await own(user),
  );
  const foundIds = newsBreaks.map((newsBreak) => newsBreak._id!.toString());
  const notFoundIds = ids.filter((id) => !foundIds.includes(id));

  const result = await NewsBreakRepository.updateManyByIds(
    foundIds,
    limitStatus(user, payload),
  );

  if (result.modifiedCount > 0) {
    await invalidateCacheByPattern(`${CACHE_PREFIX}:*`);
  }

  return {
    count: result.modifiedCount,
    not_found_ids: notFoundIds,
  };
};

export const updateNewsBreaks = async (
  ids: string[],
  payload: Partial<Pick<TNewsBreak, 'status'>>,
): Promise<{
  count: number;
  not_found_ids: string[];
}> => {
  const newsBreaks = await NewsBreakRepository.findManyByIds(ids);
  const foundIds = newsBreaks.map((newsBreak) => newsBreak._id!.toString());
  const notFoundIds = ids.filter((id) => !foundIds.includes(id));

  const result = await NewsBreakRepository.updateManyByIds(foundIds, payload);

  if (result.modifiedCount > 0) {
    await invalidateCacheByPattern(`${CACHE_PREFIX}:*`);
  }

  return {
    count: result.modifiedCount,
    not_found_ids: notFoundIds,
  };
};

export const deleteSelfNewsBreak = async (
  user: TJwtPayload,
  id: string,
): Promise<void> => {
  const newsBreak = await NewsBreakRepository.findById(id, await own(user));
  if (!newsBreak) {
    throw new AppError(httpStatus.NOT_FOUND, 'News-Break not found');
  }

  await newsBreak.softDelete();
  await invalidateCacheByPattern(`${CACHE_PREFIX}:*`);
};

export const deleteNewsBreak = async (id: string): Promise<void> => {
  const newsBreak = await NewsBreakRepository.findById(id);
  if (!newsBreak) {
    throw new AppError(httpStatus.NOT_FOUND, 'News-Break not found');
  }

  await newsBreak.softDelete();
  await invalidateCacheByPattern(`${CACHE_PREFIX}:*`);
};

export const deleteNewsBreakPermanent = async (id: string): Promise<void> => {
  const newsBreak = await NewsBreakRepository.findByIdLean(id);
  if (!newsBreak) {
    throw new AppError(httpStatus.NOT_FOUND, 'News-Break not found');
  }

  await NewsBreakRepository.hardDeleteById(id);
};

export const deleteSelfNewsBreaks = async (
  user: TJwtPayload,
  ids: string[],
): Promise<{
  count: number;
  not_found_ids: string[];
}> => {
  const newsBreaks = await NewsBreakRepository.findManyByIds(
    ids,
    await own(user),
  );
  const foundIds = newsBreaks.map((newsBreak) => newsBreak._id!.toString());
  const notFoundIds = ids.filter((id) => !foundIds.includes(id));

  await NewsBreakRepository.softDeleteManyByIds(foundIds);

  return {
    count: foundIds.length,
    not_found_ids: notFoundIds,
  };
};

export const deleteNewsBreaks = async (
  ids: string[],
): Promise<{
  count: number;
  not_found_ids: string[];
}> => {
  const newsBreaks = await NewsBreakRepository.findManyByIds(ids);
  const foundIds = newsBreaks.map((newsBreak) => newsBreak._id!.toString());
  const notFoundIds = ids.filter((id) => !foundIds.includes(id));

  await NewsBreakRepository.softDeleteManyByIds(foundIds);

  return {
    count: foundIds.length,
    not_found_ids: notFoundIds,
  };
};

export const deleteNewsBreaksPermanent = async (
  ids: string[],
): Promise<{
  count: number;
  not_found_ids: string[];
}> => {
  const newsBreaks = await NewsBreakRepository.findManyByIds(ids);
  const foundIds = newsBreaks.map((newsBreak) => newsBreak._id!.toString());
  const notFoundIds = ids.filter((id) => !foundIds.includes(id));

  await NewsBreakRepository.hardDeleteManyByIds(foundIds);

  return {
    count: foundIds.length,
    not_found_ids: notFoundIds,
  };
};

export const restoreSelfNewsBreak = async (
  user: TJwtPayload,
  id: string,
): Promise<TNewsBreak> => {
  const newsBreak = await NewsBreakRepository.restoreById(id, await own(user));
  if (!newsBreak) {
    throw new AppError(
      httpStatus.NOT_FOUND,
      'News-Break not found or not deleted',
    );
  }

  return newsBreak.toObject();
};

export const restoreNewsBreak = async (id: string): Promise<TNewsBreak> => {
  const newsBreak = await NewsBreakRepository.restoreById(id);
  if (!newsBreak) {
    throw new AppError(
      httpStatus.NOT_FOUND,
      'News-Break not found or not deleted',
    );
  }

  return newsBreak.toObject();
};

export const restoreSelfNewsBreaks = async (
  user: TJwtPayload,
  ids: string[],
): Promise<{
  count: number;
  not_found_ids: string[];
}> => {
  const mine = await own(user);
  const result = await NewsBreakRepository.restoreManyByIds(ids, mine);

  const restoredNewsBreaks = await NewsBreakRepository.findManyByIds(ids, mine);
  const restoredIds = restoredNewsBreaks.map((newsBreak) =>
    newsBreak._id!.toString(),
  );
  const notFoundIds = ids.filter((id) => !restoredIds.includes(id));

  return {
    count: result.modifiedCount,
    not_found_ids: notFoundIds,
  };
};

export const restoreNewsBreaks = async (
  ids: string[],
): Promise<{
  count: number;
  not_found_ids: string[];
}> => {
  const result = await NewsBreakRepository.restoreManyByIds(ids);

  const restoredNewsBreaks = await NewsBreakRepository.findManyByIds(ids);
  const restoredIds = restoredNewsBreaks.map((newsBreak) =>
    newsBreak._id!.toString(),
  );
  const notFoundIds = ids.filter((id) => !restoredIds.includes(id));

  return {
    count: result.modifiedCount,
    not_found_ids: notFoundIds,
  };
};
