import AppQueryFind from '../../builder/app-query-find';
import { AiAuditLog } from './ai-audit-log.model';
import { TAiAuditLog, TAiAuditLogDocument } from './ai-audit-log.type';

export const create = async (entry: TAiAuditLog): Promise<void> => {
  await AiAuditLog.create(entry);
};

export const findPaginated = async (
  query: Record<string, unknown>,
  filter: Record<string, unknown>,
) =>
  await new AppQueryFind<TAiAuditLogDocument>(AiAuditLog, query, filter)
    .populate({ path: 'actor', select: '_id name email image' })
    .filter(['entity_type', 'entity_id', 'actor', 'action'])
    .sort(['created_at'])
    .paginate()
    .tap((q) => q.lean())
    .execute();
