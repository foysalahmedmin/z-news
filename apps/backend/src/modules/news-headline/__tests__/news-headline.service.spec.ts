import httpStatus from 'http-status';
import mongoose from 'mongoose';
import AppError from '../../../builder/app-error';
import { TJwtPayload } from '../../../types/jsonwebtoken.type';
import * as NewsRepository from '../../news/news.repository';
import * as NewsHeadlineRepository from '../news-headline.repository';
import * as NewsHeadlineService from '../news-headline.service';
import { TNewsHeadline } from '../news-headline.type';

// Mock the repository
jest.mock('../news-headline.repository');
jest.mock('../../news/news.repository');
jest.mock('../../../utils/cache.utils', () => ({
  generateCacheKey: jest.fn(),
  invalidateCacheByPattern: jest.fn(),
  withCache: jest.fn((_key: string, _ttl: number, cb: () => Promise<unknown>) =>
    cb(),
  ),
}));

describe('NewsHeadline Service', () => {
  const mockUser: TJwtPayload = {
    _id: 'user_id',
    name: 'Test User',
    email: 'test@example.com',
    role: 'admin',
  };
  const mockId = new mongoose.Types.ObjectId().toString();
  const mockNewsId = new mongoose.Types.ObjectId();

  const mockNewsHeadline: TNewsHeadline = {
    news: mockNewsId,
    status: 'published',
    is_deleted: false,
  };

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createNewsHeadline', () => {
    it('should create a news headline', async () => {
      (NewsHeadlineRepository.create as jest.Mock).mockResolvedValue(
        mockNewsHeadline,
      );

      const result = await NewsHeadlineService.createNewsHeadline(
        mockUser,
        mockNewsHeadline,
      );

      expect(NewsHeadlineRepository.create).toHaveBeenCalledWith(
        mockNewsHeadline,
      );
      expect(result).toEqual(mockNewsHeadline);
    });

    it('should throw error if user not provided', async () => {
      await expect(
        NewsHeadlineService.createNewsHeadline(
          null as unknown as TJwtPayload,
          mockNewsHeadline,
        ),
      ).rejects.toThrow(new AppError(httpStatus.NOT_FOUND, 'User not found'));
    });
  });

  describe('getNewsHeadline', () => {
    it('should return a news headline by id', async () => {
      (NewsHeadlineRepository.findByIdLean as jest.Mock).mockResolvedValue(
        mockNewsHeadline,
      );

      const result = await NewsHeadlineService.getNewsHeadline(mockId);

      expect(NewsHeadlineRepository.findByIdLean).toHaveBeenCalledWith(mockId);
      expect(result).toEqual(mockNewsHeadline);
    });

    it('should throw error if news headline not found', async () => {
      (NewsHeadlineRepository.findByIdLean as jest.Mock).mockResolvedValue(
        null,
      );

      await expect(NewsHeadlineService.getNewsHeadline(mockId)).rejects.toThrow(
        new AppError(httpStatus.NOT_FOUND, 'News-Headline not found'),
      );
    });
  });

  describe('updateNewsHeadline', () => {
    it('should update a news headline', async () => {
      const payload: Partial<TNewsHeadline> = { status: 'archived' };
      const updatedHeadline = {
        ...mockNewsHeadline,
        ...payload,
        toObject: () => updatedHeadline,
      };
      (NewsHeadlineRepository.updateById as jest.Mock).mockResolvedValue(
        updatedHeadline,
      );

      const result = await NewsHeadlineService.updateNewsHeadline(
        mockId,
        payload,
      );

      expect(NewsHeadlineRepository.updateById).toHaveBeenCalledWith(
        mockId,
        payload,
      );
      expect(result).toEqual(updatedHeadline);
    });
  });

  describe('restoreNewsHeadline', () => {
    it('should restore a deleted news headline', async () => {
      const restoredHeadline = {
        ...mockNewsHeadline,
        toObject: () => restoredHeadline,
      };
      (NewsHeadlineRepository.restoreById as jest.Mock).mockResolvedValue(
        restoredHeadline,
      );

      const result = await NewsHeadlineService.restoreNewsHeadline(mockId);

      expect(NewsHeadlineRepository.restoreById).toHaveBeenCalledWith(mockId);
      expect(result).toEqual(restoredHeadline);
    });
  });

  it('gives readers only entries whose article is published', async () => {
    (NewsHeadlineRepository.findNewsIds as jest.Mock).mockResolvedValue([
      mockNewsId,
      'draft',
    ]);
    (NewsRepository.findPublishedIds as jest.Mock).mockResolvedValue([
      mockNewsId,
    ]);

    await NewsHeadlineService.getPublicNewsHeadlines({ page: 1 });

    expect(NewsHeadlineRepository.findPaginated).toHaveBeenCalledWith(
      { page: 1 },
      expect.objectContaining({
        status: 'published',
        $and: [{ news: { $in: [mockNewsId] } }],
      }),
      true,
    );
  });

  describe('an author', () => {
    const author: TJwtPayload = { ...mockUser, role: 'author' };
    const own = { news: { $in: [mockNewsId] } };

    beforeEach(() => {
      (NewsRepository.findIdsByAuthor as jest.Mock).mockResolvedValue([
        mockNewsId,
      ]);
    });

    it('adds an article of their own, but not as published', async () => {
      (NewsRepository.findOneLean as jest.Mock).mockResolvedValue({});

      await NewsHeadlineService.createNewsHeadline(author, mockNewsHeadline);

      expect(NewsHeadlineRepository.create).toHaveBeenCalledWith({
        ...mockNewsHeadline,
        status: 'pending',
      });
    });

    it('cannot add the article of someone else', async () => {
      (NewsRepository.findOneLean as jest.Mock).mockResolvedValue(null);

      await expect(
        NewsHeadlineService.createNewsHeadline(author, mockNewsHeadline),
      ).rejects.toThrow('News not found');
      expect(NewsHeadlineRepository.create).not.toHaveBeenCalled();
    });

    it('lists, changes and removes only entries of their own articles', async () => {
      (NewsRepository.findOneLean as jest.Mock).mockResolvedValue(null);
      (NewsHeadlineRepository.updateById as jest.Mock).mockResolvedValue(null);
      (NewsHeadlineRepository.findById as jest.Mock).mockResolvedValue(null);

      await NewsHeadlineService.getSelfNewsHeadlines(author, { page: 1 });
      expect(NewsHeadlineRepository.findPaginated).toHaveBeenCalledWith(
        { page: 1 },
        own,
      );
      await expect(
        NewsHeadlineService.updateSelfNewsHeadline(author, mockId, {
          status: 'published',
        }),
      ).rejects.toThrow('not found');
      expect(NewsHeadlineRepository.updateById).toHaveBeenCalledWith(
        mockId,
        { status: 'pending' },
        own,
      );
      await expect(
        NewsHeadlineService.updateSelfNewsHeadline(author, mockId, {
          news: mockNewsId,
        }),
      ).rejects.toThrow('News not found');
      await expect(
        NewsHeadlineService.deleteSelfNewsHeadline(author, mockId),
      ).rejects.toThrow('not found');
      expect(NewsHeadlineRepository.findById).toHaveBeenCalledWith(mockId, own);
    });
  });
});
