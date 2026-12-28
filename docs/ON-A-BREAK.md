# MatchaMap is on a break

Taken down on 27 December 2026 because `matchamap.club` is no longer registered and the site sent its API calls, admin sign-in included, to `api.matchamap.club`.

What changed: `frontend/package.json` `build` publishes `frontend/on-a-break/` instead of the site. The code, the Worker `matchamap-api-production` and the `matchamap-db` database are unchanged.

## Bring it back

1. Register `matchamap.club` again and add `api.matchamap.club` to the Worker (see [DEPLOYMENT.md](./DEPLOYMENT.md)). If you use another domain, change `VITE_API_URL` in `frontend/.env.production`, and `COOKIE_DOMAIN` and `ALLOWED_ORIGINS` in `backend/wrangler.toml`. The site and the API must share a domain, or admin sign-in will not work.
2. In `frontend/package.json`, set `build` back to `vite build` and remove `build:site`. Delete `frontend/on-a-break/` and this file.
3. Push `main`, which builds the site on Cloudflare Pages. Deploy the Worker with `cd backend && npm run deploy` while the CI Cloudflare token is broken.

Until the domain is registered again, do not open older `*.matchamap.pages.dev` preview or deployment addresses and sign in: they still call the old domain. Whoever registers the domain is also still listed in `ALLOWED_ORIGINS`.
