# MatchaMap: agent guide

Mobile-first **curated guide** to matcha cafes in Toronto (more cities later): map, list, cafe detail, events, About (promotes the creator vivisual.diary), optional localStorage passport, and an editor-only admin panel. Not a social network: no public accounts, profiles, reviews, uploads, follows, feeds, store or notifications. Scope: `docs/PRODUCT_FOUNDATION.md`, `docs/SIMPLIFICATION_PLAN.md`.

Stack: React 19, Zustand 5, Vite 7, Tailwind 4, TypeScript strict (`frontend/`); Cloudflare Workers + D1 + Drizzle, itty-router (`backend/`); shared API types in `shared/types/`. npm workspaces, Node ≥ 22.

## Commands (repo root)

```bash
npm run dev / npm run dev:backend      # Vite / wrangler dev
npm test                               # FRONTEND only (runs test:budget first)
cd backend && npx vitest run           # backend tests (Workers pool)
npm run typecheck                      # all workspaces
npm run lint:ci                        # lint frontend, backend, shared (max 0 warnings; baseline in eslint-suppressions.json, shrink it with `npm run lint:prune`)
npm run build
npm run bundle:check --workspace=frontend   # fails over the 100KB/page budget
cd backend && npm run db:generate && npm run db:migrate:local   # after editing backend/drizzle/schema.ts
```

Before committing: frontend and backend tests, typecheck and build pass; check 320px width and bundle size for UI changes.

## Hard rules

- **User-facing strings** come from `frontend/src/constants/copy.ts` (`COPY`), never hardcoded.
- **Backend calls** go through `frontend/src/utils/api.ts` (`api.*`). No new direct `fetch()`; the only exceptions are `authStore.ts`, `utils/routing.ts` (external routing API) and the `analyticsBatcher.ts` unload fallback.
- **UI** uses `@/components/ui` (buttons, badges, dialogs, skeletons), icons from `@/components/icons` (never `lucide-react` directly), Tailwind scale or `styles/spacing.ts` tokens (no arbitrary values like `p-[16px]`).
- **Mobile-first:** base styles for 320px, touch targets ≥ 44px, no hover-only interactions. **Performance:** routes and heavy components lazy-loaded, < 100KB gzipped JS per page; rely on the React Compiler instead of manual memoization.
- **TypeScript:** no `any`; functional components with a props interface and named export; split files over ~300 lines.
- **Tests:** follow the anti-bloat rules in `docs/TESTING.md` (test behaviour via public interfaces, one test per behaviour, new tests must fail without the change, delete tests with their code). The test budget (`scripts/test-budget.json`) fails over-size suites; after deleting tests run `node scripts/check-test-budget.mjs --update`, and justify any growth in the commit.
- **Commits:** `type(scope): description` (feat, fix, docs, style, refactor, test, chore).

## Safety, auth and deploy rules

- **Pushing to `main` deploys to production.** CI (`.github/workflows/ci.yml`) runs tests, then D1 migrations, the Worker deploy and the Pages deploy. Don't run deploy or `db:migrate:prod` commands yourself unless the task says to.
- **Never edit the production database by hand.** Schema changes go through Drizzle migrations; drift handling and rollback are in `docs/DEPLOYMENT.md`.
- Cloudflare Pages must not also build from Git (it would ship before CI finishes); production comes only from CI.
- Deploy runs only on trusted pushes to `main`. Fork PRs get no secrets; don't use `pull_request_target` to run untrusted code with secrets.
- Never log, print or commit secrets or auth tokens. Secrets live in `wrangler secret` and GitHub repo secrets, not in files.
- Auth is for editors only (JWT in httpOnly cookies). The backend enforces JWT + admin role; frontend flags only show or hide UI. `ENABLE_USER_ACCOUNTS` stays off in prod.
- **CI cost:** keep a single job with one `npm ci`, PR-only `concurrency` cancellation (never cancel `main` mid-deploy), `fetch-depth: 1`, no warm-cache jobs. If job names change, update branch protection (`.github/BRANCH_PROTECTION_SETUP.md`). Details: `docs/CI.md`, `.cursor/rules/ci-github-actions.mdc`.
- **GitHub:** use the GitHub MCP tools (`mcp__github__*`) for issues, PRs and pushes, not the `gh` CLI. Local git commands (status, diff, log, fetch, checkout, pull) are fine.

## Where to look

| Task | Read first |
|------|-----------|
| Frontend patterns (copy, API client, UI, state, hooks, perf, mobile) | `docs/CONVENTIONS.md` |
| Writing or fixing tests, mocks, test helpers | `docs/TESTING.md`, `frontend/src/test/helpers.ts` |
| API endpoints, data model, auth, architecture | `docs/TECH_SPEC.md`, `backend/src/routes/`, `backend/drizzle/schema.ts` |
| Frontend calls to the API | `frontend/src/utils/api.ts` |
| Pages and routes | `frontend/src/components/AppRoutes.tsx` (routes, lazy loading); pages are `components/MapView`, `ListView`, `DetailView` (cafe detail), `EventsView`, `AboutPage`; admin in `components/admin/` |
| Data fetching and global state | `frontend/src/stores/dataStore.ts` (cafes, events), other stores in `frontend/src/stores/` |
| Feature flags | `frontend/src/config/features.yaml`, `docs/feature-flags-guide.md` |
| Add a city | `docs/adding-new-cities.md` (or `/add-city`) |
| Deploy, secrets, migrations, rollback | `docs/DEPLOYMENT.md` |
| CI workflow | `docs/CI.md` |
| Backend local setup | `docs/QUICKSTART_BACKEND.md` |
| React Compiler | `docs/REACT_COMPILER.md` |
| All docs | `docs/README.md` |

Slash commands for common tasks are in `.claude/commands/` (add-city, feature-toggle, deploy-check, fix-ci, …). `/migration` is out of date (it targets `workers/migrations/`); use `npm run db:generate` instead.
