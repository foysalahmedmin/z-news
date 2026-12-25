import { z } from 'zod';

// These links are shown on the public profile, so only http(s) is allowed.
// An empty string clears the link.
const linkSchema = (name: string) =>
  z
    .string()
    .max(200, `${name} URL cannot exceed 200 characters`)
    .refine(
      (value) => !value || /^https?:\/\/\S+$/i.test(value),
      `Invalid ${name} URL`,
    )
    .optional();

const createUserProfileSchema = z.object({
  body: z.object({
    bio: z.string().max(500, 'Bio cannot exceed 500 characters').optional(),
    location: z
      .string()
      .max(100, 'Location cannot exceed 100 characters')
      .optional(),
    website: linkSchema('Website'),
    social_links: z
      .object({
        twitter: linkSchema('Twitter'),
        facebook: linkSchema('Facebook'),
        linkedin: linkSchema('LinkedIn'),
        instagram: linkSchema('Instagram'),
      })
      .optional(),
  }),
});

const updateUserProfileSchema = createUserProfileSchema;

const updateNotificationPreferencesSchema = z.object({
  body: z.object({
    notification_preferences: z
      .object({
        email_notifications: z.boolean().optional(),
        push_notifications: z.boolean().optional(),
        comment_replies: z.boolean().optional(),
        article_updates: z.boolean().optional(),
        newsletter: z.boolean().optional(),
      })
      .optional(),
    email_frequency: z.enum(['instant', 'daily', 'weekly', 'never']).optional(),
  }),
});

const followAuthorSchema = z.object({
  body: z.object({
    author_id: z.string({
      required_error: 'Author ID is required',
    }),
  }),
});

const followCategorySchema = z.object({
  body: z.object({
    category_id: z.string({
      required_error: 'Category ID is required',
    }),
  }),
});

const followTopicSchema = z.object({
  body: z.object({
    topic: z.string({
      required_error: 'Topic is required',
    }),
  }),
});

const addBadgeSchema = z.object({
  params: z.object({
    userId: z.string({
      required_error: 'User ID is required',
    }),
  }),
  body: z.object({
    badge_id: z.string({
      required_error: 'Badge ID is required',
    }),
  }),
});

const idSchema = z.string().refine((val) => /^[0-9a-fA-F]{24}$/.test(val), {
  message: 'Invalid ID format',
});

const unfollowAuthorSchema = z.object({
  params: z.object({ authorId: idSchema }),
});

const unfollowCategorySchema = z.object({
  params: z.object({ categoryId: idSchema }),
});

const unfollowTopicSchema = z.object({
  params: z.object({
    topic: z.string({ required_error: 'Topic is required' }).min(1),
  }),
});

export const UserProfileValidation = {
  createUserProfileSchema,
  updateUserProfileSchema,
  updateNotificationPreferencesSchema,
  followAuthorSchema,
  followCategorySchema,
  followTopicSchema,
  unfollowAuthorSchema,
  unfollowCategorySchema,
  unfollowTopicSchema,
  addBadgeSchema,
};
