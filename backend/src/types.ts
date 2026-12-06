// Cloudflare Workers environment bindings
export interface Env {
  DB: D1Database;
  ENVIRONMENT: string;
  ALLOWED_ORIGINS: string;
  GOOGLE_PLACES_API_KEY: string;
  JWT_SECRET: string;
  COOKIE_DOMAIN?: string; // Optional: Cookie domain for authentication (e.g., .matchamap.club for subdomain sharing)
}
