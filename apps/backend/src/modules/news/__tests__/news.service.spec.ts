import httpStatus from 'http-status';
import mongoose from 'mongoose';
import AppError from '../../../builder/app-error';
import { TJwtPayload } from '../../../types/jsonwebtoken.type';
import * as NewsRepository from '../news.repository';
import * as NewsService from '../news.service';
import { TNews } from '../news.type';

// Mock the repository with explicit factory to avoid loading mongoose models
jest.mock('../news.repository', () => ({
  create: jest.fn(),
  findById: jest.fn(),
  findOne: jest.fn(),
  findOneLean: jest.fn(),
  findMany: jest.fn(),
  findManyLean: jest.fn(),
  findPublicPaginated: jest.fn(),
  findSelfPaginated: jest.fn(),
  findAdminPaginated: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  updateOne: jest.fn(),
  updateMany: jest.fn(),
  restoreById: jest.fn(),
  restoreManyByIds: jest.fn(),
  deleteById: jest.fn(),
  deleteMany: jest.fn(),
}));
jest.mock('../../../utils/cache.utils', () => ({
  generateCacheKey: jest.fn(),
  invalidateCacheByPattern: jest.fn(),
  withCache: jest.fn((_key: string, _ttl: number, cb: () => Promise<unknown>) =>
    cb(),
  ),
}));
// Mock heavy cross-module dependencies
jest.mock('../../article-version/article-version.service', () => ({
  ArticleVersionService: { createVersion: jest.fn() },
}));
jest.mock('../../notification/notification.service', () => ({
  sendNewsNotification: jest.fn(),
}));
jest.mock('../../file/file.service', () => ({
  deleteFilePermanent: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../../category/category.model', () => ({
  Category: { aggregate: jest.fn().mockResolvedValue([]) },
}));
jest.mock('../../article-version/article-version.model', () => ({
  ArticleVersion: { deleteMany: jest.fn().mockResolvedValue(undefined) },
}));
jest.mock('../../bookmark/bookmark.model', () => ({
  Bookmark: { deleteMany: jest.fn().mockResolvedValue(undefined) },
}));
jest.mock('../../comment/comment.model', () => ({
  Comment: { deleteMany: jest.fn().mockResolvedValue(undefined) },
}));
jest.mock('../../reaction/reaction.model', () => ({
  Reaction: { deleteMany: jest.fn().mockResolvedValue(undefined) },
}));
jest.mock('../../poll/poll.model', () => ({
  Poll: { deleteMany: jest.fn().mockResolvedValue(undefined) },
}));

describe('News Service', () => {
  const mockUser: TJwtPayload = {
    _id: '507f1f77bcf86cd799439011',
    name: 'Test User',
    email: 'test@example.com',
    role: 'admin',
  };
  const mockId = new mongoose.Types.ObjectId().toString();

  const mockNews: TNews = {
    title: 'Test News',
    slug: 'test-news',
    content: '<p>Content</p>',
    author: new mongoose.Types.ObjectId(mockUser._id),
    status: 'draft',
    content_type: 'article',
    sensitivity_level: 'public',
    views: 0,
    likes: 0,
    dislikes: 0,
    comments: 0,
    is_deleted: false,
  };

  const mockNewsDoc = {
    ...mockNews,
    _id: new mongoose.Types.ObjectId(),
    toObject: () => mockNews,
    softDelete: jest.fn(),
    populate: jest.fn().mockReturnThis(),
  };

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createNews', () => {
    it('should create a news article', async () => {
      (NewsRepository.create as jest.Mock).mockResolvedValue(mockNewsDoc);

      const result = await NewsService.createNews(mockUser, mockNews);

      expect(NewsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ author: mockUser._id }),
      );
      expect(result).toEqual(mockNews);
    });

    it('should not let authors publish or feature', async () => {
      (NewsRepository.create as jest.Mock).mockResolvedValue(mockNewsDoc);

      await NewsService.createNews(
        { ...mockUser, role: 'author' },
        { ...mockNews, status: 'published', is_featured: true },
      );

      const saved = (NewsRepository.create as jest.Mock).mock.calls[0][0];
      expect(saved.status).toBe('pending');
      expect(saved).not.toHaveProperty('is_featured');
    });
  });

  describe('restoreSelfNews', () => {
    it('should restore only the caller own article', async () => {
      (NewsRepository.restoreById as jest.Mock).mockResolvedValue(null);

      await expect(
        NewsService.restoreSelfNews({ ...mockUser, role: 'author' }, mockId),
      ).rejects.toThrow(AppError);
      expect(NewsRepository.restoreById).toHaveBeenCalledWith(mockId, {
        author: mockUser._id,
      });
    });
  });

  describe('getNews', () => {
    it('should return a news article by id', async () => {
      (NewsRepository.findOneLean as jest.Mock).mockResolvedValue(mockNews);

      const result = await NewsService.getNews(mockUser, mockId);

      expect(NewsRepository.findOneLean).toHaveBeenCalledWith(
        { _id: mockId },
        expect.any(Array),
      );
      expect(result).toEqual(mockNews);
    });

    it('should only return the caller own article for authors', async () => {
      (NewsRepository.findOneLean as jest.Mock).mockResolvedValue(mockNews);

      await NewsService.getNews({ ...mockUser, role: 'author' }, mockId);

      expect(NewsRepository.findOneLean).toHaveBeenCalledWith(
        { _id: mockId, author: mockUser._id },
        expect.any(Array),
      );
    });

    it('should throw error if news not found', async () => {
      (NewsRepository.findOneLean as jest.Mock).mockResolvedValue(null);

      await expect(NewsService.getNews(mockUser, mockId)).rejects.toThrow(
        new AppError(httpStatus.NOT_FOUND, 'News not found'),
      );
    });
  });

  describe('getPublicNews', () => {
    it('should return a published news article by slug', async () => {
      (NewsRepository.findOneLean as jest.Mock).mockResolvedValue(mockNews);

      const result = await NewsService.getPublicNews('test-news');

      expect(NewsRepository.findOneLean).toHaveBeenCalledWith(
        { slug: 'test-news', status: 'published' },
        expect.any(Array),
      );
      expect(result).toEqual(mockNews);
    });

    it('should throw error if published news not found', async () => {
      (NewsRepository.findOneLean as jest.Mock).mockResolvedValue(null);

      await expect(NewsService.getPublicNews('non-existent')).rejects.toThrow(
        new AppError(httpStatus.NOT_FOUND, 'News not found'),
      );
    });
  });

  describe('getPublicBulkNews', () => {
    const list = (query: Record<string, unknown>) => {
      (NewsRepository.findPublicPaginated as jest.Mock).mockResolvedValue({
        data: [mockNews, { ...mockNews, description: 'Written by hand' }],
        meta: { total: 2, page: 1, limit: 20 },
      });
      return NewsService.getPublicBulkNews(query);
    };

    it('should return an excerpt instead of the whole article', async () => {
      const { data } = await list({});

      expect(data[0]).not.toHaveProperty('content');
      expect(data[0].description).toBe('Content');
      expect(data[1].description).toBe('Written by hand');
    });

    it('should return the content when asked for by name', async () => {
      const { data } = await list({ fields: 'title,content' });

      expect(data[0].content).toBe(mockNews.content);
    });

    it('should filter by calendar days in Bangladesh', async () => {
      await list({
        published_at_gte: '2026-12-18',
        published_at_lte: '2026-12-25',
      });

      expect(NewsRepository.findPublicPaginated).toHaveBeenCalledWith(
        {},
        {
          published_at: {
            $gte: new Date('2026-12-18T00:00:00.000+06:00'),
            $lte: new Date('2026-12-25T23:59:59.999+06:00'),
          },
        },
        expect.anything(),
      );
    });

    it('should reject an invalid date', async () => {
      await expect(list({ published_at: 'yesterday' })).rejects.toThrow(
        'Invalid date',
      );
    });
  });

  describe('deleteNews', () => {
    it('should soft delete a news article', async () => {
      (NewsRepository.findById as jest.Mock).mockResolvedValue(mockNewsDoc);

      await NewsService.deleteNews(mockId);

      expect(NewsRepository.findById).toHaveBeenCalledWith(mockId);
      expect(mockNewsDoc.softDelete).toHaveBeenCalled();
    });

    it('should throw error if news not found', async () => {
      (NewsRepository.findById as jest.Mock).mockResolvedValue(null);

      await expect(NewsService.deleteNews(mockId)).rejects.toThrow(
        new AppError(httpStatus.NOT_FOUND, 'News not found'),
      );
    });
  });

  describe('updateNews', () => {
    it('should update a news article', async () => {
      (NewsRepository.findOneLean as jest.Mock).mockResolvedValue(mockNews);
      (NewsRepository.findManyLean as jest.Mock).mockResolvedValue([]);
      (NewsRepository.findByIdAndUpdate as jest.Mock).mockResolvedValue(
        mockNewsDoc,
      );

      const result = await NewsService.updateNews(mockUser, mockId, {
        title: 'Updated Title',
      });

      expect(NewsRepository.findOneLean).toHaveBeenCalledWith({ _id: mockId });
      expect(result).toBeDefined();
    });

    it('should save the dates and an emptied field', async () => {
      (NewsRepository.findOneLean as jest.Mock).mockResolvedValue(mockNews);
      (NewsRepository.findByIdAndUpdate as jest.Mock).mockResolvedValue(
        mockNewsDoc,
      );
      const published_at = new Date('2026-12-20T10:00:00.000Z');
      const expired_at = null as unknown as undefined;

      await NewsService.updateNews(mockUser, mockId, {
        published_at,
        expired_at,
      });

      expect(NewsRepository.findByIdAndUpdate).toHaveBeenCalledWith(
        mockId,
        expect.objectContaining({ published_at, expired_at: null }),
      );
    });

    it('should throw error if news not found', async () => {
      (NewsRepository.findOneLean as jest.Mock).mockResolvedValue(null);

      await expect(
        NewsService.updateNews(mockUser, mockId, { title: 'Updated' }),
      ).rejects.toThrow(new AppError(httpStatus.NOT_FOUND, 'News not found'));
    });
  });
});
