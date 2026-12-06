import { Env } from '../types';
import { SECURITY_CONSTANTS } from '../constants';

/**
 * Security headers added to every API response (see utils/response.ts).
 */
export function getSecurityHeaders(env: Env): Record<string, string> {
  const headers: Record<string, string> = {
    // Prevent MIME type sniffing
    'X-Content-Type-Options': 'nosniff',

    // Prevent clickjacking
    'X-Frame-Options': 'DENY',

    // Enable browser XSS protection (legacy, but doesn't hurt)
    'X-XSS-Protection': '1; mode=block',

    // Don't send referrer to external sites
    'Referrer-Policy': 'strict-origin-when-cross-origin',

    // Prevent browsers from guessing content type
    'X-Download-Options': 'noopen',

    // Permissions policy (restrict browser features)
    'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',

    // API only serves JSON, never content
    'Content-Security-Policy': "default-src 'none'",
  };

  // HSTS (production only)
  if (env.ENVIRONMENT === 'production') {
    headers['Strict-Transport-Security'] = `max-age=${SECURITY_CONSTANTS.HSTS_MAX_AGE}; includeSubDomains; preload`;
  }

  return headers;
}
