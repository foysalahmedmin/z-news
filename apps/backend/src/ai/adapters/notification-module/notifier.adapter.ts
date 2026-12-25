/* eslint-disable no-console */
import { AI_ADMIN_ROLES } from '../../../modules/ai-audit-log/ai-audit-log.policy';
import { createNotification } from '../../../modules/notification/notification.service';
import { TNotifier } from '../../ports/notifier.port';

export const createNotifier = (): TNotifier => ({
  async alert({ title, message, url }) {
    try {
      await createNotification(
        {
          type: 'ai-alert',
          title,
          message: message.slice(0, 500),
          priority: 'high',
          channels: ['web'],
          audience: { roles: AI_ADMIN_ROLES },
        },
        { url, source: 'ai-automation' },
      );
    } catch (error) {
      console.error('❌ AI alert could not be sent:', title, error);
    }
  },
});
