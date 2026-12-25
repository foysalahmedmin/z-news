import express from 'express';
import AiAuditLogRoutes from '../modules/ai-audit-log/ai-audit-log.route';
import AiCommandRoutes from '../modules/ai-command/ai-command.route';
import AiRunRoutes from '../modules/ai-run/ai-run.route';
import AiSettingRoutes from '../modules/ai-setting/ai-setting.route';
import AiSourceRoutes from '../modules/ai-source/ai-source.route';
import ArticleVersionRoutes from '../modules/article-version/article-version.route';
import authRoutes from '../modules/auth/auth.route';
import BadgeRoutes from '../modules/badge/badge.route';
import BookmarkRoutes from '../modules/bookmark/bookmark.route';
import categoryRoutes from '../modules/category/category.route';
import { EnhancedCommentRoutes } from '../modules/comment/comment-enhanced.route';
import CommentRoutes from '../modules/comment/comment.route';
import ContactRoutes from '../modules/contact/contact.route';
import DashboardRoutes from '../modules/dashboard/dashboard.route';
import eventRoutes from '../modules/event/event.route';
import fileRoutes from '../modules/file/file.route';
import guestRoutes from '../modules/guest/guest.route';
import mediaRoutes from '../modules/media/media.route';
import NewsBreakRoutes from '../modules/news-break/news-break.route';
import NewsHeadlineRoutes from '../modules/news-headline/news-headline.route';
import NewsRoutes from '../modules/news/news.route';
import NotificationRecipientRoutes from '../modules/notification-recipient/notification-recipient.route';
import notificationRoutes from '../modules/notification/notification.route';
import PollRoutes from '../modules/poll/poll.route';
import ReactionRoutes from '../modules/reaction/reaction.route';
import SchedulerRoutes from '../modules/scheduler/scheduler.route';

import TemplateRoutes from '../modules/template/template.route';
import UserProfileRoutes from '../modules/user-profile/user-profile.route';
import userRoutes from '../modules/user/user.route';
import ViewRoutes from '../modules/view/view.route';
import WorkflowRoutes from '../modules/workflow/workflow.route';

const router = express.Router();

const moduleRoutes = [
  {
    path: '/auth',
    route: authRoutes,
  },
  {
    path: '/user',
    route: userRoutes,
  },
  {
    path: '/guest',
    route: guestRoutes,
  },
  {
    path: '/notification',
    route: notificationRoutes,
  },
  {
    path: '/notification-recipient',
    route: NotificationRecipientRoutes,
  },
  {
    path: '/event',
    route: eventRoutes,
  },
  {
    path: '/file',
    route: fileRoutes,
  },
  {
    path: '/category',
    route: categoryRoutes,
  },
  {
    path: '/news',
    route: NewsRoutes,
  },
  {
    path: '/news-headline',
    route: NewsHeadlineRoutes,
  },
  {
    path: '/news-break',
    route: NewsBreakRoutes,
  },
  {
    path: '/comment',
    route: CommentRoutes,
  },
  {
    path: '/contact',
    route: ContactRoutes,
  },
  {
    path: '/reaction',
    route: ReactionRoutes,
  },
  {
    path: '/view',
    route: ViewRoutes,
  },
  {
    path: '/dashboard',
    route: DashboardRoutes,
  },
  {
    path: '/media',
    route: mediaRoutes,
  },

  {
    path: '/user-profile',
    route: UserProfileRoutes,
  },
  {
    path: '/badge',
    route: BadgeRoutes,
  },
  {
    path: '/bookmark',
    route: BookmarkRoutes,
  },
  {
    path: '/poll',
    route: PollRoutes,
  },
  {
    path: '/article-version',
    route: ArticleVersionRoutes,
  },
  {
    path: '/comment-enhanced',
    route: EnhancedCommentRoutes,
  },
  {
    path: '/workflow',
    route: WorkflowRoutes,
  },
  {
    path: '/template',
    route: TemplateRoutes,
  },
  {
    path: '/cron',
    route: SchedulerRoutes,
  },
  {
    path: '/ai-setting',
    route: AiSettingRoutes,
  },
  {
    path: '/ai-source',
    route: AiSourceRoutes,
  },
  {
    path: '/ai-run',
    route: AiRunRoutes,
  },
  {
    path: '/ai-command',
    route: AiCommandRoutes,
  },
  {
    path: '/ai-audit-log',
    route: AiAuditLogRoutes,
  },
];

moduleRoutes.forEach((route) => router.use(route.path, route.route));

export default router;
