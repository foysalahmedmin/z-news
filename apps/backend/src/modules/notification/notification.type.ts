import { Document, Model, Types } from 'mongoose';
import { TRole } from '../../types/jsonwebtoken.type';

export type TStatus = 'active' | 'inactive' | 'archived';
export type TPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TChannel = 'web' | 'push' | 'email';
export type TType =
  | 'news-request'
  | 'news-request-approval'
  | 'news-headline-request'
  | 'news-headline-request-approval'
  | 'news-break-request'
  | 'news-break-request-approval'
  | 'reaction'
  | 'comment'
  | 'reply'
  | 'announcement'
  | 'ai-alert';

export type TNotification = {
  _id?: Types.ObjectId;
  title: string;
  message: string;
  type: TType;
  priority?: TPriority;
  channels: TChannel[];
  // Alerts of the AI worker have no sender.
  sender?: Types.ObjectId | string;
  expires_at?: Date;
  status?: TStatus;
  is_deleted?: boolean;
  audience?: {
    roles?: TRole[];
    user_ids?: string[];
  };
};

export interface TNotificationDocument extends TNotification, Document {
  _id: Types.ObjectId;
  softDelete(): Promise<TNotificationDocument | null>;
}

export type TNotificationModel = Model<TNotificationDocument> & {
  isCategoryExist(_id: string): Promise<TNotificationDocument | null>;
};
