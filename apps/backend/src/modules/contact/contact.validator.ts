import { z } from 'zod';

const submitContactSchema = z.object({
  body: z.object({
    name: z
      .string({ required_error: 'Name is required' })
      .trim()
      .min(1, 'Name is required')
      .max(100, 'Name cannot exceed 100 characters'),
    email: z
      .string({ required_error: 'Email is required' })
      .trim()
      .email('Invalid email address')
      .max(200, 'Email cannot exceed 200 characters'),
    message: z
      .string({ required_error: 'Message is required' })
      .trim()
      .min(1, 'Message is required')
      .max(5000, 'Message cannot exceed 5000 characters'),
  }),
});

export const ContactValidation = {
  submitContactSchema,
};
