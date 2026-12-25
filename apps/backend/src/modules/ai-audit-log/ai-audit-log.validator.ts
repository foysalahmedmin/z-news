import { z } from 'zod';

const idSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, { message: 'Invalid ID format' });

export const getAuditLogsValidationSchema = z.object({
  query: z.object({
    entity_type: z.enum(['ai-setting', 'ai-source', 'ai-run']).optional(),
    entity_id: z.string().max(60).optional(),
    actor: idSchema.optional(),
    action: z.string().max(60).optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
  }),
});
