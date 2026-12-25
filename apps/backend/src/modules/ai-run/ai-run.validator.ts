import { z } from 'zod';

export const runOperationValidationSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, { message: 'Invalid ID format' }),
  }),
});

export const getRunsValidationSchema = z.object({
  query: z.object({
    status: z
      .enum([
        'queued',
        'running',
        'completed',
        'partial',
        'failed',
        'cancelled',
        'missed',
        'skipped',
      ])
      .optional(),
    trigger: z.enum(['schedule', 'manual']).optional(),
    day_key: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, { message: 'Dates look like 2026-11-16' })
      .optional(),
  }),
});
