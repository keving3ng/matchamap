# Frontend conventions

**Last updated:** 2026-12-06

The detailed patterns behind the hard rules in [`../CLAUDE.md`](../CLAUDE.md). Code in `frontend/src/` is the source of truth; `@/` is an alias for `frontend/src/`.

## Copy constants (i18n-ready)

Every user-facing string lives in `frontend/src/constants/copy.ts` (`COPY`, `as const`). Don't hardcode strings in components.

```tsx
import { COPY } from '@/constants/copy'
<button onClick={handleClick}>{COPY.map.getDirections}</button>
```

Add new copy as a nested group; use functions for interpolation:

```ts
myFeature: {
  title: 'My Feature',
  errorMessage: (error: string) => `Error: ${error}`,
},
```

Exceptions: data from the API (cafe names, addresses, reviews), console debug messages, and test data.

## API client

All backend calls go through `frontend/src/utils/api.ts` (`api.*`). It handles the base URL (`VITE_API_URL` + `/api`), cookie auth, 401/403 → session-expired dialog, typing, and cache-busting on GETs.

```tsx
import { api } from '@/utils/api'
await api.waitlist.join(email)
```

Modules: `cafes`, `cities`, `events`, `health`, `places`, `drinks`, `waitlist`, `stats`, `adminAnalytics`, `contact`. To add an endpoint, write a function that calls `fetchAPI('/path', { method, body: JSON.stringify(data) })` in a `xxxAPI` object and register it in `export const api`.

Direct `fetch()` exists only in:
- `stores/authStore.ts`: login/refresh/logout/me (fetchAPI depends on it, so it can't use fetchAPI).
- `utils/routing.ts`: OpenRouteService, an external API.
- `utils/analyticsBatcher.ts`: page-unload fallback for `sendBeacon`.

Don't add more.

## Shared UI components

Use `@/components/ui` (`frontend/src/components/ui/index.ts`) instead of hand-styled elements:

- Buttons: `PrimaryButton`, `SecondaryButton`, `IconButton` (44px targets, active state, focus rings)
- Badges: `StatusBadge`
- Dialogs: `AlertDialog`, `ErrorAlert`
- Loading: `Skeleton`, `ListSkeleton`

```tsx
<PrimaryButton icon={Navigation} onClick={handleClick}>{COPY.map.getDirections}</PrimaryButton>
<StatusBadge variant="success">{COPY.map.openNow}</StatusBadge>
```

Design tokens are in `frontend/src/styles/spacing.ts` (`spacing.cardPadding` 16px, `spacing.sectionGap` 24px, `spacing.minTouchTarget` 44px, `borderRadius`, `zIndex.modal` 9999). Use Tailwind scale classes (`p-4`) or tokens, not arbitrary values (`p-[16px]`).

Icons: import from `@/components/icons` (re-exports single lucide icons so they tree-shake), never from `lucide-react` directly. Add new icons to `components/icons/index.ts`.

## Lazy data loading

Views that fetch their own data use `useLazyData` (`hooks/useLazyData.ts`), which skips the fetch if the store already has the data:

```tsx
const { fetchEvents, eventsFetched } = useDataStore()
useLazyData(fetchEvents, eventsFetched)
```

Don't use it for components that get data by props (MapView, ListView, PassportView), for data that must refetch on every mount, or for initial page-load data (that loads in `components/AppRoutes.tsx`).

## State

Zustand stores in `frontend/src/stores/`: `locationStore`, `visitedCafesStore` (localStorage), `uiStore`, `authStore`, `dataStore` (cafes, events), `cityStore`, `cafeStore`, `adminStore`.

- Use a store for state shared by 3+ components, persisted state, or auth/global UI state; otherwise local state or a hook.
- Keep stores single-purpose and typed with an interface; use `persist` middleware for what must survive refresh.
- Prefer a store over prop drilling.

Hooks in `frontend/src/hooks/`: `useAppFeatures`, `useCafeSelection`, `useFeatureToggle`, `useGeolocation`, `useLazyData`, `useLeafletMap`, `useRouteVisualization`, `useSessionExpiry`, `useVisitedCafes`. One concern per hook, `use` prefix, return objects not arrays, JSDoc on complex ones.

## Structure and naming

```
frontend/src/
├── components/   ui/ (shared), admin/, auth/, icons/, top-level views, __tests__/
├── hooks/        custom hooks only
├── stores/       Zustand stores only
├── utils/        pure functions only
├── types/        frontend types (shared API types: shared/types/)
├── styles/       index.css, spacing.ts (tokens)
├── constants/    copy.ts, cafeFields.ts
├── config/       features.yaml (flags)
└── test/         setup.ts, helpers.ts
```

- Components: PascalCase file = one component, functional, `.tsx`, `interface XxxProps` before the component, named export (`export const Xxx`). Route components are default-exported for `React.lazy`.
- Hooks `useXxx.ts`, utilities/stores camelCase.
- No `any`. Split components over ~300 lines. Extract a component when code repeats, a hook for reusable stateful logic, a utility for pure logic.

## Performance

Targets: LCP < 2.5s, FID < 100ms, CLS < 0.1, TTI < 3.5s on 3G, **< 100KB gzipped JS per page**.

- Routes are lazy-loaded in `components/AppRoutes.tsx`; keep heavy components (admin, Leaflet) lazy.
- The React Compiler handles memoization; follow the Rules of React and avoid manual `memo`/`useMemo`/`useCallback` ([`REACT_COMPILER.md`](./REACT_COMPILER.md)).
- Manual chunks in `frontend/vite.config.js`: `vendor` (react), `router`, `maps` (leaflet), `state` (zustand), `utils` (dompurify). Gzip and Brotli assets are built there too.
- Before adding a dependency: `npm run build:analyze --workspace=frontend` (treemap) and `npm run bundle:check --workspace=frontend` (fails over budget). Prefer browser APIs and small, tree-shakeable ES modules; avoid `import *`.
- WebP images, sized, lazy-loaded. Prefer CSS animation over JS.

## Mobile-first

- Base styles are for 320–640px; scale up with `sm:` (640), `md:` (768), `lg:` (1024).
- Touch targets ≥ 44×44px, no hover-only interactions, one-handed use first, swipe where it fits.
- Test at 320px and on real iOS Safari (primary) and Android Chrome.

## Feature flags

Defined in `frontend/src/config/features.yaml` with `dev`/`prod` values; read with `useFeatureToggle('ENABLE_X')`. See [`feature-flags-guide.md`](./feature-flags-guide.md) and the `/feature-toggle` command.

## Review checklist

- [ ] `npm test`, `npm run typecheck`, `npm run build` pass; no browser console errors
- [ ] No `any`; props interfaces defined
- [ ] Copy constants, API client, shared UI components, tokens used
- [ ] Works at 320px, touch targets ≥ 44px, no hover-only UI
- [ ] Lazy loading where appropriate; bundle still under budget
- [ ] Components < 300 lines, single responsibility
- [ ] New behaviour has tests that fail without it ([`TESTING.md`](./TESTING.md))
