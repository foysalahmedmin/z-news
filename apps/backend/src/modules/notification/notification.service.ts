/* eslint-disable no-console */
import httpStatus from 'http-status';
import AppError from '../../builder/app-error';
import config from '../../config/env';
import { emitToUser } from '../../config/socket';
import {
  generateCacheKey,
  invalidateNamespaces,
  withCache,
} from '../../utils/cache.utils';
import { sendEmail } from '../../utils/send-email';
import { News } from '../news/news.model';
import { NotificationRecipient } from '../notification-recipient/notification-recipient.model';
import { TNotificationMetadata } from '../notification-recipient/notification-recipient.type';
import { UserProfile } from '../user-profile/user-profile.model';
import { User } from '../user/user.model';
import * as NotificationRepository from './notification.repository';
import { TNotification, TType } from './notification.type';

const CACHE_PREFIX = 'notification';
const CACHE_TTL = 300; // 5 minutes

// The sent messages and each person's own list are cached apart.
const refreshCache = () =>
  invalidateNamespaces(CACHE_PREFIX, 'notification-recipient');

// A deleted message also leaves the lists of the people who received it.
const recall = async (ids: string[]) => {
  await NotificationRecipient.updateMany(
    { notification: { $in: ids } },
    { is_deleted: true },
  );
  await refreshCache();
};

const recallPermanent = async (ids: string[]) => {
  await NotificationRecipient.deleteMany({ notification: { $in: ids } });
  await refreshCache();
};

export const createNotification = async (
  data: TNotification,
  // What every recipient gets with it, such as the page to open.
  metadata?: TNotificationMetadata,
): Promise<TNotification> => {
  const result = await NotificationRepository.create(data);

  const roles = data.audience?.roles;
  const userIds = data.audience?.user_ids;

  if ((roles && roles.length) || (userIds && userIds.length)) {
    try {
      const recipientIds = new Set<string>();

      if (roles && roles.length) {
        const users = await User.find({ role: { $in: roles } }, '_id');
        users.forEach((user) => recipientIds.add(user._id.toString()));
      }

      if (userIds && userIds.length) {
        userIds.forEach((userId) => recipientIds.add(userId));
      }

      if (recipientIds.size > 0) {
        const recipients = Array.from(recipientIds).map((recipientId) => ({
          notification: result._id,
          recipient: recipientId,
          is_read: false,
          ...(metadata && { metadata }),
        }));

        await NotificationRecipient.insertMany(recipients);
      }
    } catch (error) {
      console.error('❌ Failed to fan out notification to recipients:', error);
    }
  }

  await refreshCache();
  return result;
};

export const sendNewsNotification = async (payload: {
  news: string;
  sender: string;
  type: TType;
}) => {
  try {
    const news = await News.findById(payload.news).populate('author').lean();
    const sender = await User.findById(payload.sender).lean();
    const type = payload.type;

    if (type === 'news-request' && news && sender) {
      const notificationPayload: TNotification = {
        title: 'New News Request',
        message: `${sender?.name || 'Author'} has submitted a news request: "${news.title}"`,
        type: 'news-request',
        priority: 'medium',
        channels: ['web', 'push'],
        sender: sender?._id.toString(),
      };

      const notification =
        await NotificationRepository.create(notificationPayload);

      const admins = await User.find({
        role: { $in: ['super-admin', 'admin'] },
      });

      const recipients = admins.map((admin) => ({
        notification: notification._id,
        recipient: admin._id,
        metadata: {
          url: `/admin/news-articles/${news._id.toString()}`,
          source: 'news-management',
          reference: news._id.toString(),
          actions: [
            {
              title: 'Review',
              type: 'news-view',
              url: `/admin/news-articles/${news._id.toString()}`,
            },
            {
              title: 'Published',
              type: 'news-published',
            },
          ],
        },
      }));

      await NotificationRecipient.insertMany(recipients);
      await refreshCache();

      // Emit to each admin individually
      const populatedRecipients = await NotificationRecipient.find({
        notification: notification._id,
      })
        .populate([
          {
            path: 'notification',
            select:
              '_id title message type sender priority channels created_at',
          },
          { path: 'recipient', select: '_id name email image role' },
        ])
        .lean();

      // Send to each admin individually for better targeting
      for (const recipient of populatedRecipients) {
        if (
          recipient.recipient &&
          typeof recipient.recipient === 'object' &&
          '_id' in recipient.recipient
        ) {
          emitToUser(
            recipient.recipient._id.toString(),
            'notification-recipient-created',
            recipient,
          );
        }
      }
    }
    if (type === 'news-request-approval' && news?.author && sender) {
      // `author` is populated above.
      const author = news.author as unknown as {
        _id: { toString(): string };
        email?: string;
      };
      const authorId = author._id.toString();
      const outcome = news.status === 'draft' ? 'returned' : news.status;
      const notificationPayload: TNotification = {
        title: 'Article review',
        message: `${sender?.name || 'Admin'} has ${outcome} your article: "${news.title}"`,
        type: 'news-request-approval',
        priority: 'medium',
        channels: ['web', 'push'],
        sender: sender?._id.toString(),
      };

      const notification =
        await NotificationRepository.create(notificationPayload);

      const recipient = {
        notification: notification._id,
        recipient: authorId,
        metadata: {
          url: `/admin/news-articles/${news._id.toString()}`,
          source: 'news-management',
          reference: news._id.toString(),
          actions: [
            {
              title: 'Review',
              type: 'news-view',
              url: `/admin/news-articles/${news._id.toString()}`,
            },
          ],
        },
      };

      const createdRecipient = await NotificationRecipient.create(recipient);
      await refreshCache();

      const result = await NotificationRecipient.findOne({
        _id: createdRecipient._id,
      })
        .populate([
          {
            path: 'notification',
            select:
              '_id title message type sender priority channels created_at',
          },
          { path: 'recipient', select: '_id name email image role' },
        ])
        .lean();

      // Send to the news author
      if (result) {
        emitToUser(authorId, 'notification-recipient-created', result);

        if (author.email) {
          const profile = await UserProfile.findOne({
            user: authorId,
          }).lean();
          const emailEnabled =
            profile?.notification_preferences?.email_notifications !== false;
          if (emailEnabled) {
            sendEmail({
              to: author.email,
              subject: notificationPayload.title,
              text: `${notificationPayload.message}\n\n${config.adminpanel_url}${recipient.metadata.url}`,
            }).catch((err) =>
              console.error('Failed to send notification email:', err),
            );
          }
        }
      }
    }
  } catch (error) {
    console.error('❌ Failed to send news request notification:', error);
  }
};

export const getNotification = async (id: string): Promise<TNotification> => {
  return await withCache(
    generateCacheKey(CACHE_PREFIX, ['id', id]),
    CACHE_TTL,
    async () => {
      const result = await NotificationRepository.findByIdLean(id);
      if (!result) {
        throw new AppError(httpStatus.NOT_FOUND, 'Notification not found');
      }
      return result;
    },
  );
};

export const getNotifications = async (
  query: Record<string, unknown>,
): Promise<{
  data: TNotification[];
  meta: { total: number; page: number; limit: number };
}> => {
  const cacheKey = generateCacheKey(CACHE_PREFIX, ['list', query]);
  return await withCache(cacheKey, CACHE_TTL, () =>
    NotificationRepository.findPaginated(query),
  );
};

export const updateNotification = async (
  id: string,
  payload: Partial<
    Pick<TNotification, 'title' | 'message' | 'type' | 'priority'>
  >,
): Promise<TNotification> => {
  const exists = await NotificationRepository.findByIdLean(id);
  if (!exists) {
    throw new AppError(httpStatus.NOT_FOUND, 'Notification not found');
  }

  const result = await NotificationRepository.updateById(id, payload);
  if (result) {
    await refreshCache();
  }

  return result!;
};

export const updateNotifications = async (
  ids: string[],
  payload: Partial<Pick<TNotification, 'status'>>,
): Promise<{
  count: number;
  not_found_ids: string[];
}> => {
  const notifications = await NotificationRepository.findManyByIds(ids);
  const foundIds = notifications.map((n) => n._id!.toString());
  const notFoundIds = ids.filter((id) => !foundIds.includes(id));

  const result = await NotificationRepository.updateManyByIds(
    foundIds,
    payload,
  );

  return {
    count: result.modifiedCount,
    not_found_ids: notFoundIds,
  };
};

export const deleteNotification = async (id: string): Promise<void> => {
  const notification = await NotificationRepository.findById(id);
  if (!notification) {
    throw new AppError(httpStatus.NOT_FOUND, 'Notification not found');
  }

  await notification.softDelete();
  await recall([id]);
};

export const deleteNotificationPermanent = async (
  id: string,
): Promise<void> => {
  const notification = await NotificationRepository.findByIdWithBypass(id);
  if (!notification) {
    throw new AppError(httpStatus.NOT_FOUND, 'Notification not found');
  }

  await NotificationRepository.hardDeleteById(id);
  await recallPermanent([id]);
};

export const deleteNotifications = async (
  ids: string[],
): Promise<{
  count: number;
  not_found_ids: string[];
}> => {
  const notifications = await NotificationRepository.findManyByIds(ids);
  const foundIds = notifications.map((n) => n._id!.toString());
  const notFoundIds = ids.filter((id) => !foundIds.includes(id));

  await NotificationRepository.softDeleteManyByIds(foundIds);
  await recall(foundIds);

  return {
    count: foundIds.length,
    not_found_ids: notFoundIds,
  };
};

export const deleteNotificationsPermanent = async (
  ids: string[],
): Promise<{
  count: number;
  not_found_ids: string[];
}> => {
  const notifications = await NotificationRepository.findManyByIdsBypass(ids, {
    is_deleted: true,
  });
  const foundIds = notifications.map((n) => n._id!.toString());
  const notFoundIds = ids.filter((id) => !foundIds.includes(id));

  await NotificationRepository.hardDeleteManyByIds(foundIds);
  await recallPermanent(foundIds);

  return {
    count: foundIds.length,
    not_found_ids: notFoundIds,
  };
};

export const restoreNotification = async (
  id: string,
): Promise<TNotification> => {
  const notification = await NotificationRepository.restoreById(id);

  if (!notification) {
    throw new AppError(
      httpStatus.NOT_FOUND,
      'Notification not found or not deleted',
    );
  }

  return notification;
};

export const restoreNotifications = async (
  ids: string[],
): Promise<{
  count: number;
  not_found_ids: string[];
}> => {
  const result = await NotificationRepository.restoreManyByIds(ids);

  const restoredNotifications = await NotificationRepository.findManyByIds(ids);
  const restoredIds = restoredNotifications.map((n) => n._id!.toString());
  const notFoundIds = ids.filter((id) => !restoredIds.includes(id));

  return {
    count: result.modifiedCount,
    not_found_ids: notFoundIds,
  };
};
