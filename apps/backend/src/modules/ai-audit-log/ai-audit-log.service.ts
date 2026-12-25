import * as AiAuditLogRepository from './ai-audit-log.repository';
import { TAiActor, TAiAuditLog } from './ai-audit-log.type';

export const recordAudit = async (
  actor: TAiActor,
  entry: Pick<
    TAiAuditLog,
    'action' | 'entity_type' | 'entity_id' | 'changes' | 'reason'
  >,
): Promise<void> =>
  await AiAuditLogRepository.create({
    ...entry,
    actor: actor._id,
    actor_role: actor.role,
    ip: actor.ip,
  });

export const getAuditLogs = async ({
  from,
  to,
  ...query
}: Record<string, unknown>) => {
  const created_at = {
    ...(from ? { $gte: new Date(String(from)) } : {}),
    ...(to ? { $lte: new Date(String(to)) } : {}),
  };
  return await AiAuditLogRepository.findPaginated(
    query,
    Object.keys(created_at).length ? { created_at } : {},
  );
};
