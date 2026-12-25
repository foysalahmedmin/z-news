import { z } from 'zod';

const idSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, { message: 'Invalid ID format' });

const urlSchema = z
  .string()
  .trim()
  .max(2000)
  .url('This is not a web address')
  .refine((url) => /^https?:\/\//i.test(url), {
    message: 'Addresses start with http:// or https://',
  });

const urlsSchema = z.array(urlSchema).max(20);

// 'Example.com' and 'https://example.com/' both mean 'example.com'.
const hostSchema = z
  .string()
  .trim()
  .max(253)
  .transform((host, context) => {
    const url = /^https?:\/\//i.test(host) ? host : `http://${host}`;
    const name = URL.canParse(url) ? new URL(url).hostname : '';
    if (!/^([a-z0-9-]+\.)+[a-z][a-z0-9-]+$/.test(name)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Not a host name: ${host}`,
      });
      return z.NEVER;
    }
    return name;
  });

const selectorSchema = z.string().trim().max(300).optional();

const configFields = {
  homepage_url: urlSchema,
  feed_urls: urlsSchema.optional(),
  sitemap_urls: urlsSchema.optional(),
  listing_urls: urlsSchema.optional(),
  allowed_hosts: z.array(hostSchema).max(20).optional(),
  selectors: z
    .object({
      link: selectorSchema,
      title: selectorSchema,
      content: selectorSchema,
      published_at: selectorSchema,
      exclude: z.array(z.string().trim().min(1).max(300)).max(20).optional(),
    })
    .strict()
    .optional(),
  live_url_patterns: z
    .array(z.string().trim().min(2).max(100))
    .max(20)
    .optional(),
};

const sourceFields = {
  ...configFields,
  name: z.string().trim().min(2, 'The name is too short').max(100),
  priority: z.number().int().min(1).max(5).optional(),
  schedule_slots: z
    .array(
      z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, {
        message: 'Times look like 08:30',
      }),
    )
    .max(24)
    .optional(),
  max_items_per_run: z.number().int().min(1).max(100).optional(),
  max_items_per_day: z.number().int().min(1).max(1000).nullable().optional(),
};

export const createSourceValidationSchema = z.object({
  body: z.object(sourceFields).strict(),
});

export const updateSourceValidationSchema = z.object({
  params: z.object({ id: idSchema }),
  body: z
    .object({
      ...sourceFields,
      name: sourceFields.name.optional(),
      homepage_url: urlSchema.optional(),
      is_enabled: z.boolean().optional(),
      paused_until: z.coerce.date().nullable().optional(),
    })
    .strict(),
});

export const reviewTermsValidationSchema = z.object({
  params: z.object({ id: idSchema }),
  body: z
    .object({
      note: z.string().trim().min(5, 'Write what the terms allow').max(1000),
    })
    .strict(),
});

export const testSourceValidationSchema = z.object({
  body: z.object(configFields).strict(),
});

export const sourceOperationValidationSchema = z.object({
  params: z.object({ id: idSchema }),
});

export const getSourcesValidationSchema = z.object({
  query: z.object({
    is_enabled: z.enum(['true', 'false']).optional(),
    is_deleted: z.enum(['true', 'false']).optional(),
    health_status: z
      .enum(['unchecked', 'ok', 'degraded', 'failing', 'blocked'])
      .optional(),
  }),
});
