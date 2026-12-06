# MatchaMap Technical Spec

**Last updated:** 2026-12-06

Short reference for how the system fits together. The code is the source of truth; this page tells you where to look. Day-to-day patterns live in [`CONVENTIONS.md`](./CONVENTIONS.md); product scope in [`PRODUCT_FOUNDATION.md`](./PRODUCT_FOUNDATION.md).

## Architecture

```
Browser (React SPA on Cloudflare Pages)
        │  REST + JSON, auth via httpOnly cookies
        ▼
Cloudflare Worker (itty-router, backend/src/index.ts)
        │  Drizzle ORM
        ▼
Cloudflare D1 (SQLite)                 Google Places API (admin lookups only)
```

| Layer | Stack | Entry point |
|-------|-------|-------------|
| Frontend | React 19, React Router 7, Zustand 5, Tailwind 4, Leaflet, Vite 7 | `frontend/src/main.tsx`, routes in `frontend/src/components/AppRoutes.tsx` |
| Backend | Cloudflare Workers, itty-router, Drizzle ORM, Zod | `backend/src/index.ts` |
| Data | Cloudflare D1 | Schema `backend/drizzle/schema.ts`, migrations `backend/drizzle/migrations/` |
| Shared types | TypeScript only | `shared/types/index.ts` |

## Frontend routes

| Path | View |
|------|------|
| `/` | Map (`MapView`) |
| `/list` | List (`ListView`) |
| `/:cityShortcode/:slug` | Cafe detail (`DetailView`) |
| `/events`, `/events/:id` | Events (flag `ENABLE_EVENTS`) |
| `/passport` | Matcha Passport, localStorage only (flag `ENABLE_PASSPORT`) |
| `/about`, `/contact` | About / vivisual.diary, contact form (flags `ENABLE_ABOUT`, `ENABLE_CONTACT`) |
| `/login` | Editor login |
| `/admin/*` | Admin panel: cafes, events, waitlist, API, misc, import, settings, stats (admin role) |

Feature flags: `frontend/src/config/features.yaml` (see [`feature-flags-guide.md`](./feature-flags-guide.md)).

## API

All routes are registered in `backend/src/index.ts`. Public reads are rate limited; admin routes need an admin JWT.

| Method | Path | Notes |
|--------|------|-------|
| GET | `/api/health` | Health check |
| GET | `/api/cafes` | List cafes. Query: `city`, `search`, `limit` (≤500), `offset` |
| GET | `/api/cafes/:id` | One cafe with drinks |
| GET | `/api/cities` | Cities with cafe counts |
| GET | `/api/drinks`, `/api/drinks/:id` | Drinks. Query: `cafeId`, `minScore`, `maxPrice`, `sort`, `order`, `limit`, `offset` |
| GET | `/api/events` | Published upcoming events |
| POST | `/api/waitlist` | Join waitlist (fraud-scored) |
| POST | `/api/contact` | Contact form, stored in `contact_submissions` |
| POST | `/api/stats/cafe/:cafeId/:stat` | Fire-and-forget counter (`view`, `directions`, `passport`, `instagram`, `tiktok`) |
| POST | `/api/stats/event/:eventId` | Event click counter |
| POST | `/api/auth/login`, `/api/auth/logout`, `/api/auth/refresh` | Session cookies |
| GET | `/api/auth/me` | Current user |
| POST/PUT/DELETE | `/api/admin/cafes[/:id]` | Cafe CRUD (soft delete) |
| POST | `/api/admin/places/lookup` | Google Maps URL → place data |
| GET/POST | `/api/admin/cafes/:cafeId/drinks` | Drinks for a cafe |
| PUT | `/api/admin/cafes/:cafeId/drinks/:drinkId/set-default` | Default drink |
| PUT/DELETE | `/api/admin/drinks/:id` | Drink update/delete |
| POST | `/api/admin/import/cafes` | Bulk import (enriched via Google Places) |
| GET | `/api/admin/export/cafes` | Export |
| GET/POST/PUT/DELETE | `/api/admin/events[/:id]` | Event CRUD |
| GET | `/api/admin/waitlist` | Waitlist with analytics |
| GET | `/api/admin/cafe-stats`, `/api/admin/event-stats` | Stats dashboards |

Responses are JSON. Errors are `{ "error": "message" }` with an HTTP status. The frontend calls these only through `frontend/src/utils/api.ts`.

## Data model

Tables (see `backend/drizzle/schema.ts` for columns):

- `cafes`: curated cafes, soft-deleted via `deleted_at`
- `drinks`: per-cafe drink scores, one default per cafe
- `events`: curated events
- `cafe_stats`, `event_stats`: counters written by `/api/stats/*`
- `users`, `user_profiles`, `sessions`: editor accounts and refresh sessions
- `waitlist`, `contact_submissions`, `admin_audit_log`

Social-era tables were dropped in migration `0023_drop_social_era_tables.sql`.

## Auth

Editors only; there is no public sign-up. Create an admin with `cd backend && npm run create-admin`.

1. `POST /api/auth/login` checks the PBKDF2 password hash (`backend/src/utils/auth.ts`), creates a row in `sessions`, and sets `access_token` and `refresh_token` httpOnly cookies (`backend/src/utils/cookies.ts`). Admin tokens live longer (`JWT_EXPIRY` in `backend/src/constants.ts`).
2. `requireAuth()` / `requireAdminAuth()` (`backend/src/middleware/auth.ts`) verify the JWT from the cookie.
3. On a 401 the frontend (`authStore.refreshAccessToken`) calls `/api/auth/refresh`; if that fails, the session-expired dialog appears.
4. `POST /api/auth/logout` deletes the session and clears cookies.

Secrets: `JWT_SECRET`, `GOOGLE_PLACES_API_KEY` (set with `npx wrangler secret put`).

## Performance and mobile

Targets (LCP < 2.5s, CLS < 0.1, < 100KB gzipped JS per page) and mobile-first rules are in [`CONVENTIONS.md`](./CONVENTIONS.md). `npm run build:analyze` and `npm run bundle:check` in `frontend/` check the bundle.
