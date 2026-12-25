import httpStatus from 'http-status';
import mongoose from 'mongoose';
import AppError from '../../../builder/app-error';
import * as NotificationService from '../notification.service';
import { TNotification } from '../notification.type';

// Mock models used directly in the service
jest.mock('../notification.model', () => ({
  Notification: {
    create: jest.fn(),
    findById: jest
      .fn()
      .mockReturnValue({ lean: jest.fn().mockResolvedValue(null) }),
    findByIdAndUpdate: jest.fn(),
    find: jest.fn(),
    updateMany: jest.fn(),
    deleteMany: jest.fn(),
    findOneAndUpdate: jest.fn(),
  },
}));
jest.mock('../../user-profile/user-profile.model', () => ({
  UserProfile: {
    findOne: jest
      .fn()
      .mockReturnValue({ lean: jest.fn().mockResolvedValue(null) }),
  },
}));
jest.mock('../../notification-recipient/notification-recipient.model', () => ({
  NotificationRecipient: {
    insertMany: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    findOne: jest.fn(),
    updateMany: jest.fn(),
  },
}));
jest.mock('../../news/news.model', () => ({
  News: { findById: jest.fn() },
}));
jest.mock('../../user/user.model', () => ({
  User: { findById: jest.fn(), find: jest.fn() },
}));
jest.mock('../../../config/socket', () => ({
  emitToUser: jest.fn(),
}));
jest.mock('../../../utils/cache.utils', () => ({
  generateCacheKey: jest.fn(),
  invalidateNamespaces: jest.fn(),
  withCache: jest.fn((_key: string, _ttl: number, cb: () => Promise<unknown>) =>
    cb(),
  ),
}));
// Mock AppQueryFind used in getNotifications
jest.mock('../../../builder/app-query-find', () => {
  return jest.fn().mockImplementation(() => ({
    search: jest.fn().mockReturnThis(),
    filter: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    paginate: jest.fn().mockReturnThis(),
    fields: jest.fn().mockReturnThis(),
    tap: jest.fn().mockReturnThis(),
    execute: jest.fn().mockResolvedValue({
      data: [],
      meta: { total: 0, page: 1, limit: 10 },
    }),
  }));
});

jest.mock('../../../utils/send-email', () => ({
  sendEmail: jest.fn().mockResolvedValue(undefined),
}));

import { emitToUser } from '../../../config/socket';
import { sendEmail } from '../../../utils/send-email';
import { News } from '../../news/news.model';
import { NotificationRecipient } from '../../notification-recipient/notification-recipient.model';
import { User } from '../../user/user.model';
import { Notification } from '../notification.model';

describe('Notification Service', () => {
  const mockId = new mongoose.Types.ObjectId().toString();
  const mockSenderId = new mongoose.Types.ObjectId();

  const mockNotification: TNotification = {
    title: 'Test Notification',
    message: 'Test message',
    type: 'news-request',
    priority: 'medium',
    channels: ['web'],
    sender: mockSenderId,
    is_deleted: false,
  };

  const mockNotificationDoc = {
    ...mockNotification,
    _id: new mongoose.Types.ObjectId(),
    toObject: () => mockNotification,
    softDelete: jest.fn().mockResolvedValue(undefined),
  };

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createNotification', () => {
    it('should create a notification', async () => {
      (Notification.create as jest.Mock).mockResolvedValue(mockNotificationDoc);

      const result =
        await NotificationService.createNotification(mockNotification);

      expect(Notification.create).toHaveBeenCalledWith(mockNotification);
      expect(result).toEqual(mockNotification);
    });

    it('should give every recipient the page to open', async () => {
      (Notification.create as jest.Mock).mockResolvedValue(mockNotificationDoc);
      (User.find as jest.Mock).mockResolvedValue([{ _id: 'admin' }]);

      await NotificationService.createNotification(
        { ...mockNotification, audience: { roles: ['admin'] } },
        { url: '/admin/ai-automation/runs' },
      );

      expect(NotificationRecipient.insertMany).toHaveBeenCalledWith([
        expect.objectContaining({
          recipient: 'admin',
          metadata: { url: '/admin/ai-automation/runs' },
        }),
      ]);
    });
  });

  describe('sendNewsNotification', () => {
    it('should tell the author about the review', async () => {
      const author = {
        _id: new mongoose.Types.ObjectId(),
        email: 'author@example.com',
      };
      const news = {
        _id: new mongoose.Types.ObjectId(),
        title: 'A story',
        status: 'draft',
        author,
      };
      const lean = (value: unknown) => ({
        lean: jest.fn().mockResolvedValue(value),
      });
      (News.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnValue(lean(news)),
      });
      (User.findById as jest.Mock).mockReturnValue(
        lean({ _id: mockSenderId, name: 'Editor' }),
      );
      (Notification.create as jest.Mock).mockResolvedValue(mockNotificationDoc);
      (NotificationRecipient.create as jest.Mock).mockResolvedValue({
        _id: 'r1',
      });
      (NotificationRecipient.findOne as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnValue(lean({ _id: 'r1' })),
      });
      (sendEmail as jest.Mock).mockResolvedValue(undefined);

      await NotificationService.sendNewsNotification({
        news: news._id.toString(),
        sender: mockSenderId.toString(),
        type: 'news-request-approval',
      });

      const url = `/admin/news-articles/${news._id.toString()}`;
      expect(NotificationRecipient.create).toHaveBeenCalledWith(
        expect.objectContaining({
          recipient: author._id.toString(),
          metadata: expect.objectContaining({ url }),
        }),
      );
      expect(emitToUser).toHaveBeenCalledWith(
        author._id.toString(),
        'notification-recipient-created',
        { _id: 'r1' },
      );
      expect(sendEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'author@example.com',
          text: expect.stringContaining(url),
        }),
      );
    });
  });

  describe('getNotification', () => {
    it('should return a notification by id', async () => {
      (Notification.findById as jest.Mock).mockReturnValue({
        lean: jest.fn().mockResolvedValue(mockNotificationDoc),
      });

      const result = await NotificationService.getNotification(mockId);

      expect(Notification.findById).toHaveBeenCalledWith(mockId);
      expect(result).toBeDefined();
    });

    it('should throw error if notification not found', async () => {
      (Notification.findById as jest.Mock).mockReturnValue({
        lean: jest.fn().mockResolvedValue(null),
      });

      await expect(NotificationService.getNotification(mockId)).rejects.toThrow(
        new AppError(httpStatus.NOT_FOUND, 'Notification not found'),
      );
    });
  });

  describe('getNotifications', () => {
    it('should return paginated notifications', async () => {
      const result = await NotificationService.getNotifications({});

      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('meta');
    });
  });

  describe('updateNotification', () => {
    it('should update a notification', async () => {
      (Notification.findById as jest.Mock).mockReturnValue({
        lean: jest.fn().mockResolvedValue(mockNotification),
      });
      (Notification.findByIdAndUpdate as jest.Mock).mockResolvedValue(
        mockNotificationDoc,
      );

      const result = await NotificationService.updateNotification(mockId, {
        title: 'Updated Title',
      });

      expect(result).toBeDefined();
    });

    it('should throw error if notification not found on update', async () => {
      (Notification.findById as jest.Mock).mockReturnValue({
        lean: jest.fn().mockResolvedValue(null),
      });

      await expect(
        NotificationService.updateNotification(mockId, { title: 'Updated' }),
      ).rejects.toThrow(
        new AppError(httpStatus.NOT_FOUND, 'Notification not found'),
      );
    });
  });

  describe('deleteNotification', () => {
    it('should soft delete a notification', async () => {
      (Notification.findById as jest.Mock).mockResolvedValue(
        mockNotificationDoc,
      );

      await NotificationService.deleteNotification(mockId);

      expect(mockNotificationDoc.softDelete).toHaveBeenCalled();
      // Otherwise the people who received it keep an empty row.
      expect(NotificationRecipient.updateMany).toHaveBeenCalledWith(
        { notification: { $in: [mockId] } },
        { is_deleted: true },
      );
    });

    it('should throw error if notification not found', async () => {
      (Notification.findById as jest.Mock).mockResolvedValue(null);

      await expect(
        NotificationService.deleteNotification(mockId),
      ).rejects.toThrow(
        new AppError(httpStatus.NOT_FOUND, 'Notification not found'),
      );
    });
  });
});
