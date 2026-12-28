# MatchaMap Deployment Guide

**Last updated:** 2026-12-06

## How production deploys

Pushing to `main` deploys. `.github/workflows/ci.yml` runs one job (see [`CI.md`](./CI.md)):

1. typecheck → lint → `npm audit` → frontend tests → backend tests
2. `npm run build`
3. `cd backend && npm run db:migrate:prod` (D1 migrations)
4. `cd backend && npx wrangler deploy --env=""` (Worker `matchamap-api-production`)
5. `npx wrangler pages deploy frontend/dist --project-name=$CLOUDFLARE_PAGES_PROJECT_NAME`

Repository secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_PAGES_PROJECT_NAME`.

**Pages must not build from Git as well.** If the Pages project is connected to GitHub, Cloudflare starts its own build on every push and can ship before CI finishes. In the dashboard (Workers & Pages → project → Settings → Builds & deployments), disconnect the repository so production comes only from CI.

| | URL |
|---|---|
| Frontend | https://matchamap.club (Pages: https://matchamap.pages.dev) |
| API | https://api.matchamap.club (Worker: `matchamap-api-production`) |
| Health | `GET /api/health` |

## First-time setup

```bash
cd backend
npx wrangler login
npx wrangler d1 create matchamap-db           # put the id in wrangler.toml
openssl rand -base64 32                       # then:
npx wrangler secret put JWT_SECRET
npx wrangler secret put GOOGLE_PLACES_API_KEY # Places API (New), restricted key
npm run db:migrate:prod
npm run create-admin                          # first editor account
```

Add `--env dev` to `secret put` / `deploy` for the `matchamap-api-dev` Worker.

### API domain and auth cookies (required)

Auth uses httpOnly cookies, so the API must be on a subdomain of the site (`api.matchamap.club`), not `*.workers.dev`; browsers won't share cookies across unrelated domains.

1. Worker → Settings → Domains & Routes → add custom domain `api.matchamap.club`.
2. Frontend: `VITE_API_URL=https://api.matchamap.club` in `frontend/.env.production`.
3. Backend `[vars]` in `backend/wrangler.toml`: `COOKIE_DOMAIN = ".matchamap.club"` and the site in `ALLOWED_ORIGINS`.

With `COOKIE_DOMAIN` set, cookies are `SameSite=Lax; Secure; Domain=.matchamap.club`, so admin sign-in works on `matchamap.club` but not on `*.pages.dev`; without it they are `SameSite=Strict` and host-only. Check with:

```bash
curl -i https://api.matchamap.club/api/auth/login -H "Content-Type: application/json" \
  -d '{"email":"admin@matchamap.club","password":"…"}'   # expect Set-Cookie … Domain=.matchamap.club
```

## Manual deploys

```bash
npm run build
cd backend && npm run deploy                 # migrations + Worker
npx wrangler pages deploy frontend/dist --project-name="<pages-project>"
npx wrangler pages deploy frontend/dist --branch preview --project-name="<pages-project>"  # preview
```

## Migrations

```bash
cd backend
npm run db:generate          # after editing drizzle/schema.ts
npm run db:migrate:local
npm run db:migrate:prod
```

**Schema drift** ("duplicate column name" and similar): never edit production by hand. To see where production is:

```bash
npx wrangler d1 execute matchamap-db --remote --command \
  "SELECT name, applied_at FROM d1_migrations ORDER BY applied_at DESC LIMIT 10;"
npx wrangler d1 execute matchamap-db --remote --command "PRAGMA table_info(cafes);"
```

If a migration's change is already present, mark it applied (`INSERT INTO d1_migrations (name, applied_at) VALUES ('<file>.sql', datetime('now'));`) and re-run `npm run db:migrate:prod`.

## Rollback

- **Frontend:** Pages → Deployments → pick a previous deployment → Rollback.
- **Worker:** Workers → Deployments → Rollback, or `npx wrangler rollback`.
- **Database:** D1 Time Travel: `npx wrangler d1 time-travel restore matchamap-db --timestamp=<ISO time>`. Back up before risky migrations with `npx wrangler d1 export matchamap-db --remote --output=backup.sql`.

## Troubleshooting

```bash
cd backend && npm run tail                      # live Worker logs
npx wrangler deployments list
npx wrangler d1 execute matchamap-db --remote --command "SELECT COUNT(*) FROM cafes"
curl -i -H "Origin: https://matchamap.club" https://api.matchamap.club/api/cafes   # CORS headers
```

- **Logged out on every navigation:** cookie domain; see *API domain and auth cookies*.
- **CORS errors:** the origin is missing from `ALLOWED_ORIGINS`.
- **`Missing required environment variables`:** a secret isn't set for that environment.
