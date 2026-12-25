/* eslint-disable no-console */
import { Flattener } from 'flattener-kit';
import fs from 'fs';
import httpStatus from 'http-status';
import mongoose from 'mongoose';
import nodePath from 'path';
import AppError from '../../builder/app-error';
import { TJwtPayload } from '../../types/jsonwebtoken.type';
import { generateCacheKey, withCache } from '../../utils/cache.utils';
import { ArticleVersion as ArticleVersionModel } from '../article-version/article-version.model';
import { ArticleVersionService } from '../article-version/article-version.service';
import { Bookmark as BookmarkModel } from '../bookmark/bookmark.model';
import { Category } from '../category/category.model';
import { Comment as CommentModel } from '../comment/comment.model';
import { deleteFilePermanent } from '../file/file.service';
import { sendNewsNotification } from '../notification/notification.service';
import { Poll as PollModel } from '../poll/poll.model';
import { Reaction as ReactionModel } from '../reaction/reaction.model';
import { slugify } from '../../utils/slugify';
import { NEWS_FEATURE_ROLES, NEWS_PUBLISH_ROLES } from './news.policy';
import * as NewsRepository from './news.repository';
import { TNews } from './news.type';

// Cache invalidation for news writes lives in the News model hooks (news.model.ts).
const CACHE_PREFIX = 'news';

// Flattener leaves Date values out, so they are put back.
const flattenUpdate = (update: Partial<TNews>) => ({
  ...Flattener.flatten(update, { safe: true }),
  ...Object.fromEntries(
    Object.entries(update).filter(([, value]) => value instanceof Date),
  ),
});

// Authors/contributors only see and manage their own articles.
const isOwnOnly = (user: TJwtPayload) =>
  user.role === 'author' || user.role === 'contributor';

// Authors/contributors may only draft or submit for review; publishing, scheduling,
// archiving and featuring are editorial decisions (editor/admin/workflow).
const applyEditorialPolicy = <T extends Partial<TNews>>(
  user: TJwtPayload,
  payload: T,
): T => {
  const update = { ...payload };
  if (!NEWS_FEATURE_ROLES.includes(user.role!)) delete update.is_featured;
  if (
    !NEWS_PUBLISH_ROLES.includes(user.role!) &&
    update.status &&
    !['draft', 'pending'].includes(update.status)
  ) {
    update.status = 'pending';
  }
  return update;
};

// Engagement counters (views, likes, dislikes, comments) are stored directly
// on the article in stats and flattened here for the response shape.
const withEngagement = async <T>(items: T[]): Promise<T[]> => {
  return items.map((item) => {
    const raw = item as Record<string, unknown> & {
      stats?: Record<string, number>;
      views?: number;
      likes?: number;
      dislikes?: number;
      comments?: number;
    };
    const stats = raw.stats || {};
    return {
      ...raw,
      views: stats.views ?? raw.views ?? 0,
      likes: stats.likes ?? raw.likes ?? 0,
      dislikes: stats.dislikes ?? raw.dislikes ?? 0,
      comments: stats.comments ?? raw.comments ?? 0,
    } as T;
  });
};

const PUBLIC_AUTHOR = { path: 'author', select: '_id name image' };

const ensureUniqueSlug = async (
  baseSlug: string,
  excludeId?: string,
): Promise<string> => {
  const escaped = baseSlug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`^${escaped}(-\\d+)?$`);

  const filter: Record<string, unknown> = { slug: pattern };
  if (excludeId) {
    filter._id = { $ne: new mongoose.Types.ObjectId(excludeId) };
  }

  const matches = await NewsRepository.findManyLean(filter, [], {
    bypassDeleted: true,
  });

  if (matches.length === 0) return baseSlug;

  const taken = new Set(matches.map((n) => n.slug));
  if (!taken.has(baseSlug)) return baseSlug;

  let counter = 2;
  while (taken.has(`${baseSlug}-${counter}`)) counter++;
  return `${baseSlug}-${counter}`;
};
const CACHE_TTL = 1800; // 30 minutes

const getCategoryIds = async ({
  category,
  category_slug,
}: {
  category?: string;
  category_slug?: string;
}) => {
  // The frontend can send `category=undefined`; ignore ids that aren't ObjectIds.
  const validId = !!category && mongoose.isValidObjectId(category);
  if (validId || category_slug) {
    const categories = await Category.aggregate([
      {
        $match: {
          $or: [
            ...(validId
              ? [{ _id: new mongoose.Types.ObjectId(category) }]
              : []),
            ...(category_slug ? [{ slug: category_slug }] : []),
          ],
        },
      },
      {
        $graphLookup: {
          from: 'categories',
          startWith: '$_id',
          connectFromField: '_id',
          connectToField: 'parent',
          as: 'descendants',
        },
      },
      {
        $project: {
          ids: {
            $concatArrays: [
              ['$_id'],
              { $map: { input: '$descendants', as: 'd', in: '$$d._id' } },
            ],
          },
        },
      },
    ]);

    if (!categories.length) return [];

    const categoryIds =
      (categories?.[0]?.ids as mongoose.Types.ObjectId[]) || [];

    return categoryIds;
  }

  return [];
};

export const uploadNewsFile = async (
  file: Express.Multer.File,
  type: 'image' | 'video' | 'audio' | 'file',
  base: string = '',
) => {
  if (!file || !type) return null;

  const path = file?.path.replace(/\\/g, '/');
  const short_path = path.split('/').slice(-3).join('/');

  return {
    type: type,
    filename: file?.filename,
    short_path: short_path,
    path: path,
    url: `${base}/${path}`,
    size: file?.size,
    mimetype: file?.mimetype,
  };
};

export const deleteNewsFile = async (filePath: string) => {
  if (!filePath) return;

  const uploadsDir = nodePath.resolve('uploads');
  const resolved = nodePath.resolve(filePath);

  if (!resolved.startsWith(uploadsDir + nodePath.sep)) {
    throw new AppError(httpStatus.BAD_REQUEST, 'Invalid file path');
  }

  fs.unlink(resolved, (err) => {
    if (err && (err as { code?: string }).code !== 'ENOENT') {
      console.warn(
        `❌ Failed to delete file: ${resolved}`,
        (err as Error).message,
      );
    } else {
      console.log(`🗑️ Deleted file: ${resolved}`);
    }
  });

  return filePath;
};

export const createNews = async (
  user: TJwtPayload,
  payload: Partial<TNews>,
): Promise<TNews> => {
  const data = {
    ...applyEditorialPolicy(user, payload),
    author: user._id as unknown as mongoose.Types.ObjectId,
  } as TNews;
  const result = await NewsRepository.create(data);
  return result.toObject() as TNews;
};

export const getPublicNews = async (slug: string): Promise<TNews> => {
  const news = await withCache(
    generateCacheKey(CACHE_PREFIX, ['slug', slug]),
    CACHE_TTL,
    async () => {
      const result = await NewsRepository.findOneLean(
        { slug: slug, status: 'published' },
        [
          PUBLIC_AUTHOR,
          { path: 'category', select: '_id name slug' },
          { path: 'categories', select: '_id name slug' },
          { path: 'event', select: '_id name slug' },
          {
            path: 'thumbnail',
            select: '_id url name filename mimetype caption metadata',
          },
          {
            path: 'video',
            select: '_id url name filename mimetype caption metadata',
          },
        ],
      );

      if (!result) {
        throw new AppError(httpStatus.NOT_FOUND, 'News not found');
      }
      return result;
    },
  );
  return (await withEngagement([news]))[0];
};

export const getSelfNews = async (
  user: TJwtPayload,
  id: string,
): Promise<TNews> => {
  // Own cache key: an owner-scoped read must never be served from the unscoped `id` key.
  const news = await withCache(
    generateCacheKey(CACHE_PREFIX, ['self', user._id, 'id', id]),
    CACHE_TTL,
    async () => {
      const result = await NewsRepository.findOneLean(
        { _id: id, author: user._id },
        [
          { path: 'author', select: '_id name email image' },
          { path: 'category', select: '_id name slug' },
          { path: 'categories', select: '_id name slug' },
          { path: 'event', select: '_id name slug' },
          {
            path: 'thumbnail',
            select: '_id url name filename mimetype caption metadata',
          },
          {
            path: 'video',
            select: '_id url name filename mimetype caption metadata',
          },
          {
            path: 'news_headline',
            select: '_id status published_at expired_at',
          },
          { path: 'news_break', select: '_id status published_at expired_at' },
        ],
      );
      if (!result) {
        throw new AppError(httpStatus.NOT_FOUND, 'News not found');
      }
      return result;
    },
  );
  return (await withEngagement([news]))[0];
};

export const getNews = async (
  user: TJwtPayload,
  id: string,
): Promise<TNews> => {
  if (isOwnOnly(user)) return await getSelfNews(user, id);

  const news = await withCache(
    generateCacheKey(CACHE_PREFIX, ['id', id]),
    CACHE_TTL,
    async () => {
      const result = await NewsRepository.findOneLean({ _id: id }, [
        { path: 'author', select: '_id name email image' },
        { path: 'category', select: '_id name slug' },
        { path: 'categories', select: '_id name slug' },
        { path: 'event', select: '_id name slug' },
        {
          path: 'thumbnail',
          select: '_id url name filename mimetype caption metadata',
        },
        {
          path: 'video',
          select: '_id url name filename mimetype caption metadata',
        },
        {
          path: 'news_headline',
          select: '_id status published_at expired_at',
        },
        { path: 'news_break', select: '_id status published_at expired_at' },
      ]);
      if (!result) {
        throw new AppError(httpStatus.NOT_FOUND, 'News not found');
      }
      return result;
    },
  );
  return (await withEngagement([news]))[0];
};

const DAY = 24 * 60 * 60 * 1000;
const BD_OFFSET = 6 * 60 * 60 * 1000;

// First and last moment of a calendar day in Bangladesh (UTC+6), wherever the server runs.
const dayRange = (value: unknown) => {
  const time = new Date(value as string).getTime();
  if (Number.isNaN(time)) {
    throw new AppError(httpStatus.BAD_REQUEST, 'Invalid date');
  }
  const start = Math.floor((time + BD_OFFSET) / DAY) * DAY - BD_OFFSET;
  return { $gte: new Date(start), $lte: new Date(start + DAY - 1) };
};

// Turns the category/date/news_ne params into server-side filters; the remaining params
// go to the query builder, which only applies the filter fields each endpoint allows.
const splitListQuery = async (
  query: Record<string, unknown>,
  { upToNow = false } = {},
) => {
  const {
    category,
    category_slug,
    published_at,
    published_at_gte,
    published_at_lte,
    date,
    news_ne,
    ...rest
  } = query;
  const filter: Record<string, unknown> = {};

  const categories_ids = await getCategoryIds({
    category: category as string,
    category_slug: category_slug as string,
  });
  if (categories_ids.length > 0) {
    filter.category = { $in: categories_ids };
  }

  if (published_at) {
    filter.published_at = dayRange(published_at);
  } else if (published_at_gte || published_at_lte) {
    filter.published_at = {
      ...(published_at_gte ? { $gte: dayRange(published_at_gte).$gte } : {}),
      ...(published_at_lte ? { $lte: dayRange(published_at_lte).$lte } : {}),
    };
  } else if (date) {
    filter.published_at = { $lte: dayRange(date).$lte };
  } else if (upToNow) {
    filter.published_at = { $lte: new Date() };
  }

  if (news_ne && mongoose.isValidObjectId(news_ne)) {
    filter._id = { $ne: news_ne };
  }

  return { rest, filter };
};

const STATUS_FACETS = [
  { key: 'published', filter: { status: 'published' } },
  { key: 'draft', filter: { status: 'draft' } },
  { key: 'pending', filter: { status: 'pending' } },
];

type TNewsList = {
  data: TNews[];
  meta: { total: number; page: number; limit: number };
};

const withListEngagement = async (result: TNewsList): Promise<TNewsList> => ({
  ...result,
  data: await withEngagement(result.data),
});

// The first lines of an article as plain text.
const toExcerpt = (html = '') =>
  html
    .replace(/<[^>]*>|&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 300);

export const getPublicBulkNews = async (
  query: Record<string, unknown>,
): Promise<TNewsList> => {
  const cacheKey = generateCacheKey(CACHE_PREFIX, ['public', 'list', query]);
  const result = await withCache(cacheKey, CACHE_TTL, async () => {
    const { rest, filter } = await splitListQuery(query, { upToNow: true });

    const list = await NewsRepository.findPublicPaginated(rest, filter, [
      PUBLIC_AUTHOR,
      { path: 'category', select: '_id name slug' },
      { path: 'categories', select: '_id name slug' },
      { path: 'event', select: '_id name slug' },
      {
        path: 'thumbnail',
        select: '_id url name filename mimetype caption metadata',
      },
      {
        path: 'video',
        select: '_id url name filename mimetype caption metadata',
      },
    ]);
    if (query.fields) return list;

    // Whole articles made a page of 20 about half a megabyte; a list needs a few lines.
    return {
      ...list,
      data: (list.data as TNews[]).map(({ content, ...news }) => ({
        ...news,
        description: news.description || toExcerpt(content),
      })) as TNews[],
    };
  });
  return await withListEngagement(result);
};

export const getSelfBulkNews = async (
  user: TJwtPayload,
  query: Record<string, unknown>,
): Promise<TNewsList> => {
  const cacheKey = generateCacheKey(CACHE_PREFIX, [
    'self',
    user._id,
    'list',
    query,
  ]);
  const result = await withCache(cacheKey, CACHE_TTL, async () => {
    const { rest, filter } = await splitListQuery(query);

    return await NewsRepository.findSelfPaginated(
      user._id,
      rest,
      filter,
      [
        { path: 'author', select: '_id name email image' },
        { path: 'category', select: '_id name slug' },
        { path: 'categories', select: '_id name slug' },
        { path: 'event', select: '_id name slug' },
        {
          path: 'thumbnail',
          select: '_id url name filename mimetype caption metadata',
        },
      ],
      STATUS_FACETS,
    );
  });
  return await withListEngagement(result);
};

export const getBulkNews = async (
  user: TJwtPayload,
  query: Record<string, unknown>,
): Promise<TNewsList> => {
  if (isOwnOnly(user)) return await getSelfBulkNews(user, query);

  const cacheKey = generateCacheKey(CACHE_PREFIX, ['admin', 'list', query]);
  const result = await withCache(cacheKey, CACHE_TTL, async () => {
    const { rest, filter } = await splitListQuery(query);

    return await NewsRepository.findAdminPaginated(
      rest,
      filter,
      [
        { path: 'author', select: '_id name email image' },
        { path: 'category', select: '_id name slug' },
        { path: 'categories', select: '_id name slug' },
        { path: 'event', select: '_id name slug' },
        {
          path: 'thumbnail',
          select: '_id url name filename mimetype caption metadata',
        },
        {
          path: 'video',
          select: '_id url name filename mimetype caption metadata',
        },
      ],
      STATUS_FACETS,
    );
  });
  return await withListEngagement(result);
};

export const updateSelfNews = async (
  user: TJwtPayload,
  id: string,
  payload: Partial<
    Pick<
      TNews,
      | 'writer'
      | 'title'
      | 'sub_title'
      | 'slug'
      | 'description'
      | 'content'
      | 'thumbnail'
      | 'video'
      | 'youtube'
      | 'tags'
      | 'category'
      | 'author'
      | 'status'
      | 'is_featured'
      | 'published_at'
      | 'expired_at'
      | 'categories'
    >
  >,
): Promise<TNews> => {
  const data = await NewsRepository.findOneLean({ _id: id, author: user._id });
  if (!data) {
    throw new AppError(httpStatus.NOT_FOUND, 'News not found');
  }

  const update: Partial<TNews> = applyEditorialPolicy(user, payload);

  if (payload.title && !payload.slug) {
    update.slug = await ensureUniqueSlug(slugify(payload.title), id);
  } else if (payload.slug && payload.slug !== data.slug) {
    update.slug = await ensureUniqueSlug(payload.slug, id);
  }

  if (
    Object.keys(payload).includes('slug') ||
    Object.keys(payload).includes('title') ||
    Object.keys(payload).includes('content')
  ) {
    update.is_edited = true;
    update.edited_at = new Date();
    update.editor = user._id as unknown as mongoose.Types.ObjectId;
  }

  const result = await NewsRepository.findByIdAndUpdate(
    id,
    flattenUpdate(update),
  );

  if (result) {
    await result.populate([
      { path: 'author', select: '_id name email image' },
      { path: 'category', select: '_id name slug' },
      { path: 'categories', select: '_id name slug' },
      { path: 'event', select: '_id name slug' },
      {
        path: 'thumbnail',
        select: '_id url name filename mimetype caption metadata',
      },
      {
        path: 'video',
        select: '_id url name filename mimetype caption metadata',
      },
    ]);
  }

  const resultLean = result?.toObject() as TNews;

  // Create a new version snapshot
  if (resultLean && update.is_edited) {
    await ArticleVersionService.createVersion(
      id,
      user._id,
      'Automatic snapshot after update',
    );
  }

  return resultLean!;
};

export const updateNews = async (
  user: TJwtPayload,
  id: string,
  payload: Partial<
    Pick<
      TNews,
      | 'writer'
      | 'title'
      | 'sub_title'
      | 'slug'
      | 'description'
      | 'content'
      | 'thumbnail'
      | 'video'
      | 'youtube'
      | 'tags'
      | 'category'
      | 'author'
      | 'status'
      | 'is_featured'
      | 'published_at'
      | 'expired_at'
      | 'categories'
    >
  >,
): Promise<TNews> => {
  const data = await NewsRepository.findOneLean({ _id: id });
  if (!data) {
    throw new AppError(httpStatus.NOT_FOUND, 'News not found');
  }

  const update: Partial<TNews> = { ...payload };

  if (payload.title && !payload.slug) {
    update.slug = await ensureUniqueSlug(slugify(payload.title), id);
  } else if (payload.slug && payload.slug !== data.slug) {
    update.slug = await ensureUniqueSlug(payload.slug, id);
  }

  if (
    Object.keys(payload).includes('slug') ||
    Object.keys(payload).includes('title') ||
    Object.keys(payload).includes('content')
  ) {
    update.is_edited = true;
    update.edited_at = new Date();
    update.editor = user._id as unknown as mongoose.Types.ObjectId;
  }

  const result = await NewsRepository.findByIdAndUpdate(
    id,
    flattenUpdate(update),
  );

  if (result) {
    await result.populate([
      { path: 'author', select: '_id name email image' },
      { path: 'category', select: '_id name slug' },
      { path: 'categories', select: '_id name slug' },
      { path: 'event', select: '_id name slug' },
      {
        path: 'thumbnail',
        select: '_id url name filename mimetype caption metadata',
      },
      {
        path: 'video',
        select: '_id url name filename mimetype caption metadata',
      },
    ]);
  }

  const resultLean = result?.toObject() as TNews;

  // Create a new version snapshot
  if (resultLean && update.is_edited) {
    await ArticleVersionService.createVersion(
      id,
      user._id,
      'Automatic snapshot after admin update',
    );
  }

  if (
    result &&
    result.author &&
    result.author._id &&
    user._id.toString() !== result.author._id.toString() &&
    data.status !== result.status &&
    result.status !== 'pending' &&
    result.status !== 'draft'
  ) {
    await sendNewsNotification({
      news: result._id.toString(),
      sender: user._id.toString(),
      type: 'news-request-approval',
    });
  }

  return result!;
};

export const updateSelfBulkNews = async (
  user: TJwtPayload,
  ids: string[],
  payload: Partial<Pick<TNews, 'status'>>,
): Promise<{
  count: number;
  not_found_ids: string[];
}> => {
  const allNews = await NewsRepository.findManyLean({
    _id: { $in: ids },
    author: user._id,
  });
  const foundIds = allNews.map((news) =>
    (news as unknown as { _id: mongoose.Types.ObjectId })._id.toString(),
  );
  const notFoundIds = ids.filter((id) => !foundIds.includes(id));

  const result = await NewsRepository.updateMany(
    { _id: { $in: foundIds }, author: user._id },
    applyEditorialPolicy(user, payload),
  );

  return {
    count: result.modifiedCount,
    not_found_ids: notFoundIds,
  };
};

export const updateBulkNews = async (
  ids: string[],
  payload: Partial<Pick<TNews, 'status'>>,
): Promise<{
  count: number;
  not_found_ids: string[];
}> => {
  const allNews = await NewsRepository.findManyLean({ _id: { $in: ids } });
  const foundIds = allNews.map((news) =>
    (news as unknown as { _id: mongoose.Types.ObjectId })._id.toString(),
  );
  const notFoundIds = ids.filter((id) => !foundIds.includes(id));

  const result = await NewsRepository.updateMany(
    { _id: { $in: foundIds } },
    { ...payload },
  );

  return {
    count: result.modifiedCount,
    not_found_ids: notFoundIds,
  };
};

export const deleteSelfNews = async (
  user: TJwtPayload,
  id: string,
): Promise<void> => {
  const news = await NewsRepository.findOne({ _id: id, author: user._id });
  if (!news) {
    throw new AppError(httpStatus.NOT_FOUND, 'News not found');
  }

  await news.softDelete();
};

export const deleteNews = async (id: string): Promise<void> => {
  const news = await NewsRepository.findById(id);
  if (!news) {
    throw new AppError(httpStatus.NOT_FOUND, 'News not found');
  }

  await news.softDelete();
};

export const deleteNewsPermanent = async (id: string): Promise<void> => {
  const news = await NewsRepository.findOneLean({ _id: id }, [], {
    bypassDeleted: true,
  });
  if (!news) {
    throw new AppError(httpStatus.NOT_FOUND, 'News not found');
  }

  // === Relational data cleanup ===
  await Promise.all([
    ArticleVersionModel.deleteMany({ news: id }),
    BookmarkModel.deleteMany({ news: id }),
    CommentModel.deleteMany({ news: id }),
    ReactionModel.deleteMany({ news: id }),
    PollModel.deleteMany({ news: id }),
  ]);

  // === Associated file cleanup ===
  const fileIds: string[] = [];
  if (news.thumbnail) fileIds.push(news.thumbnail.toString());
  if (news.video) fileIds.push(news.video.toString());
  await Promise.allSettled(fileIds.map((fid) => deleteFilePermanent(fid)));

  await NewsRepository.deleteById(id);
};

export const deleteSelfBulkNews = async (
  user: TJwtPayload,
  ids: string[],
): Promise<{
  count: number;
  not_found_ids: string[];
}> => {
  const allNews = await NewsRepository.findManyLean({
    _id: { $in: ids },
    author: user._id,
  });
  const foundIds = allNews.map((news) =>
    (news as unknown as { _id: mongoose.Types.ObjectId })._id.toString(),
  );
  const notFoundIds = ids.filter((id) => !foundIds.includes(id));

  await NewsRepository.updateMany(
    { _id: { $in: foundIds }, author: user._id },
    { is_deleted: true },
  );

  return {
    count: foundIds.length,
    not_found_ids: notFoundIds,
  };
};

export const deleteBulkNews = async (
  ids: string[],
): Promise<{
  count: number;
  not_found_ids: string[];
}> => {
  const allNews = await NewsRepository.findManyLean({ _id: { $in: ids } });
  const foundIds = allNews.map((news) =>
    (news as unknown as { _id: mongoose.Types.ObjectId })._id.toString(),
  );
  const notFoundIds = ids.filter((id) => !foundIds.includes(id));
  await NewsRepository.updateMany(
    { _id: { $in: foundIds } },
    { is_deleted: true },
  );

  return {
    count: foundIds.length,
    not_found_ids: notFoundIds,
  };
};

export const deleteBulkNewsPermanent = async (
  ids: string[],
): Promise<{
  count: number;
  not_found_ids: string[];
}> => {
  const allNews = await NewsRepository.findManyLean(
    { _id: { $in: ids }, is_deleted: true },
    [],
    { bypassDeleted: true },
  );
  const foundIds = allNews.map((news) =>
    (news as unknown as { _id: mongoose.Types.ObjectId })._id.toString(),
  );
  const notFoundIds = ids.filter((id) => !foundIds.includes(id));

  await NewsRepository.deleteMany(
    {
      _id: { $in: foundIds },
      is_deleted: true,
    },
    { bypassDeleted: true },
  );

  return {
    count: foundIds.length,
    not_found_ids: notFoundIds,
  };
};

export const restoreSelfNews = async (
  user: TJwtPayload,
  id: string,
): Promise<TNews> => {
  const news = await NewsRepository.restoreById(id, { author: user._id });

  if (!news) {
    throw new AppError(httpStatus.NOT_FOUND, 'News not found or not deleted');
  }

  return news.toObject() as TNews;
};

export const restoreNews = async (id: string): Promise<TNews> => {
  const news = await NewsRepository.restoreById(id);

  if (!news) {
    throw new AppError(httpStatus.NOT_FOUND, 'News not found or not deleted');
  }

  return news.toObject() as TNews;
};

export const restoreSelfBulkNews = async (
  user: TJwtPayload,
  ids: string[],
): Promise<{
  count: number;
  not_found_ids: string[];
}> => {
  const result = await NewsRepository.restoreManyByIds(ids, {
    author: user._id,
  });

  const restoredBulkNews = await NewsRepository.findManyLean({
    _id: { $in: ids },
    author: user._id,
  });
  const restoredIds = restoredBulkNews.map((news) =>
    (news as unknown as { _id: mongoose.Types.ObjectId })._id.toString(),
  );
  const notFoundIds = ids.filter((id) => !restoredIds.includes(id));

  return {
    count: result.modifiedCount,
    not_found_ids: notFoundIds,
  };
};

export const restoreBulkNews = async (
  ids: string[],
): Promise<{
  count: number;
  not_found_ids: string[];
}> => {
  const result = await NewsRepository.restoreManyByIds(ids);

  const restoredBulkNews = await NewsRepository.findManyLean({
    _id: { $in: ids },
  });
  const restoredIds = restoredBulkNews.map((news) =>
    (news as unknown as { _id: mongoose.Types.ObjectId })._id.toString(),
  );
  const notFoundIds = ids.filter((id) => !restoredIds.includes(id));

  return {
    count: result.modifiedCount,
    not_found_ids: notFoundIds,
  };
};
