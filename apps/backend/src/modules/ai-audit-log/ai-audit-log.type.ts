import { Document, Types } from 'mongoose';
import { TRole } from '../../types/jsonwebtoken.type';

// Who did it: the signed-in user and the address the request came from.
export type TAiActor = { _id: string; role?: TRole; ip?: string };

export type TAiAuditEntity = 'ai-setting' | 'ai-source' | 'ai-run';

export type TAiAuditChange = {
  field: string;
  before: unknown;
  after: unknown;
};

export type TAiAuditLog = {
  _id?: Types.ObjectId;
  actor: Types.ObjectId | string;
  actor_role?: TRole;
  action: string;
  entity_type: TAiAuditEntity;
  entity_id: string;
  changes?: TAiAuditChange[];
  reason?: string;
  ip?: string;
  created_at?: Date;
};

export interface TAiAuditLogDocument extends TAiAuditLog, Document {
  _id: Types.ObjectId;
}
