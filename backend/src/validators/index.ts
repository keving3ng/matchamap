import { z } from 'zod';

/**
 * Validation schemas using Zod for API input validation
 */

// Email validation
const emailSchema = z
  .string()
  .email('Invalid email format')
  .min(5, 'Email must be at least 5 characters')
  .max(254, 'Email must be less than 254 characters');

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});

// Waitlist schema
export const waitlistSchema = z.object({
  email: emailSchema,
  referralSource: z.string().max(255).optional().nullable(),
});

const CONTACT_SUBJECT_KEYS = [
  'cafe-suggestion',
  'correction',
  'general',
  'partnership',
  'feedback',
] as const;

export const contactSchema = z.object({
  name: z.string().min(1, 'Name is required').max(120, 'Name too long'),
  email: emailSchema,
  subject: z.enum(CONTACT_SUBJECT_KEYS),
  message: z.string().min(1, 'Message is required').max(10000, 'Message too long'),
});

// Drink schemas
export const createDrinkRequestSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255, 'Name too long').optional().nullable(),
  score: z.number().min(0, 'Score must be at least 0').max(100, 'Score must be at most 100'),
  priceAmount: z.number().min(0, 'Price cannot be negative').optional().nullable(),
  priceCurrency: z.string().max(10, 'Currency code too long').optional().nullable(),
  gramsUsed: z.number().min(0, 'Grams used cannot be negative').optional().nullable(),
  isDefault: z.boolean().default(false),
  notes: z.string().max(1000, 'Notes too long').optional().nullable(),
});

export const updateDrinkRequestSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255, 'Name too long').optional().nullable(),
  score: z.number().min(0, 'Score must be at least 0').max(100, 'Score must be at most 100').optional(),
  priceAmount: z.number().min(0, 'Price cannot be negative').optional().nullable(),
  priceCurrency: z.string().max(10, 'Currency code too long').optional().nullable(),
  gramsUsed: z.number().min(0, 'Grams used cannot be negative').optional().nullable(),
  isDefault: z.boolean().optional(),
  notes: z.string().max(1000, 'Notes too long').optional().nullable(),
});

export const getDrinksQuerySchema = z.object({
  cafeId: z.coerce.number().int().positive().optional(),
  minScore: z.coerce.number().min(0).max(100).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
  sort: z.enum(['name', 'score', 'price', 'createdAt'], {
    errorMap: () => ({ message: 'Sort must be one of: name, score, price, createdAt' }),
  }).default('score'),
  order: z.enum(['asc', 'desc'], {
    errorMap: () => ({ message: 'Order must be either asc or desc' }),
  }).default('desc'),
});

// Places schemas
export const lookupPlaceRequestSchema = z.object({
  googleMapsUrl: z.string().url('Invalid URL format').min(1, 'Google Maps URL is required'),
});

/**
 * Helper function to safely validate data
 * Returns { success: true, data } or { success: false, error }
 */
export function safeValidate<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; error: string } {
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  // Format Zod errors into readable message
  const errorMessage = result.error.errors
    .map((err) => `${err.path.join('.')}: ${err.message}`)
    .join('; ');
  return { success: false, error: errorMessage };
}
