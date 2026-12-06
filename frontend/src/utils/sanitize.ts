import DOMPurify from 'dompurify';

/**
 * Sanitize plain text
 *
 * Use this for user input that should be displayed as plain text
 * (e.g., cafe names, usernames, comments)
 * @param dirty - Potentially unsafe text
 * @returns Sanitized plain text
 */
export function sanitizeText(dirty: string): string {
  return DOMPurify.sanitize(dirty, {
    ALLOWED_TAGS: [], // No HTML tags allowed
    ALLOWED_ATTR: [],
  });
}
