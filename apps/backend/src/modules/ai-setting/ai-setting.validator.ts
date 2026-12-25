import { z } from 'zod';
import { isTimezone } from '../../ai/domain/slot.util';

const minutes = (min: number, max: number) =>
  z.number().int().min(min).max(max);

const reasonSchema = z.string().trim().max(300).optional();

export const updateSettingValidationSchema = z.object({
  body: z
    .object({
      enabled: z.boolean().optional(),
      schedule: z
        .object({
          timezone: z
            .string()
            .max(60)
            .refine(isTimezone, { message: 'Unknown timezone' })
            .optional(),
          times: z
            .array(
              z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, {
                message: 'Times look like 08:30',
              }),
            )
            .max(24, 'At most 24 times a day')
            .refine((times) => new Set(times).size === times.length, {
              message: 'Every time can be listed only once',
            })
            .transform((times) => [...times].sort())
            .optional(),
          grace_minutes: minutes(1, 720).optional(),
          min_gap_minutes: minutes(15, 1440).optional(),
        })
        .strict()
        .optional(),
      collector: z
        .object({
          enabled: z.boolean().optional(),
          window_hours: z.number().int().min(1).max(168).optional(),
          max_parallel_hosts: z.number().int().min(1).max(20).optional(),
          // Outlets see at most one request a second from us.
          min_request_gap_ms: z.number().int().min(1000).max(60000).optional(),
        })
        .strict()
        .optional(),
      limits: z
        .object({
          run_now_per_hour: z.number().int().min(0).max(60).optional(),
        })
        .strict()
        .optional(),
      reason: reasonSchema,
    })
    .strict(),
});

export const stopValidationSchema = z.object({
  body: z.object({ reason: reasonSchema }).strict(),
});
