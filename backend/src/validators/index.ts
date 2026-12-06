import { z } from 'zod';
import { AUTH_CONSTANTS } from '../constants';

/**
 * Validation schemas using Zod for API input validation
 */

// Email validation
const emailSchema = z
  .string()
  .email('Invalid email format')
  .min(5, 'Email must be at least 5 characters')
  .max(254, 'Email must be less than 254 characters');

// Password validation - enhanced security requirements
const passwordSchema = z
  .string()
  .min(AUTH_CONSTANTS.PASSWORD_MIN_LENGTH, `Password must be at least ${AUTH_CONSTANTS.PASSWORD_MIN_LENGTH} characters`)
  .max(128, 'Password must be less than 128 characters')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>?]/, 'Password must contain at least one special character')
  .refine((password) => {
    // Check for weak patterns
    const weakPatterns = [
      /(.)\1{2,}/, // Three or more consecutive identical characters
      /123456|abcdef|qwerty|password/i, // Common weak sequences
    ];
    return !weakPatterns.some(pattern => pattern.test(password));
  }, 'Password contains common weak patterns. Please choose a stronger password.');

// Username validation
const usernameSchema = z
  .string()
  .min(AUTH_CONSTANTS.USERNAME_MIN_LENGTH, `Username must be at least ${AUTH_CONSTANTS.USERNAME_MIN_LENGTH} characters`)
  .max(AUTH_CONSTANTS.USERNAME_MAX_LENGTH, `Username must be less than ${AUTH_CONSTANTS.USERNAME_MAX_LENGTH} characters`)
  .regex(/^[a-zA-Z0-9_-]+$/, 'Username can only contain letters, numbers, underscores, and hyphens');

// Auth schemas
export const registerSchema = z.object({
  email: emailSchema,
  username: usernameSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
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
