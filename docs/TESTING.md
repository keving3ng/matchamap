# Testing Guide

We keep a 100% pass rate and a **lean** suite. Read the **Testing rules** in [`CLAUDE.md`](../CLAUDE.md#testing-rules-anti-bloat--must-follow) before adding tests. Suite size is capped by `npm run test:budget` (`scripts/test-budget.json`).

## Running tests

```bash
npm test                                   # frontend (runs test:budget first)
cd backend && npx vitest run               # backend (Workers pool, ~16s)
npm test -- src/components/__tests__/Header.test.tsx   # one file
npm test -- -t "logout"                    # by name
npm run test:verbose --workspace=frontend  # per-test output + full console
npm run test:coverage --workspace=frontend
```

Tests live next to the code in `__tests__/` folders (`components`, `hooks`, `stores`, `utils` in the frontend; `routes/__tests__` in the backend).

## Infrastructure

- **`frontend/src/test/setup.ts`** (auto-loaded): jest-dom matchers; mocks for `IntersectionObserver`, `ResizeObserver`, `matchMedia`, `scrollTo`; Zustand-compatible `localStorage`/`sessionStorage`; mocks `features.yaml`; resets storage, flags and `mockApi` between tests.
- **`frontend/src/test/helpers.ts`**: `waitForPersistence()`, `mockApi`, `createMockCoordinates()`, `createMockLocationError()`.
- **`frontend/vitest.config.ts`**: YAML plugin, `@/` alias, JUnit output in CI. The React Compiler is **not** applied in Vitest (only in `vite.config.js`), so effects must not rely on `useCallback`-stable identities; use primitive deps or refs.
- **`backend/src/test/`**: `utils.ts` (requests, auth tokens, `cleanupTestData`), `schema.ts` (test DB schema).

**Log verbosity:** in CI (`CI=true`) passing tests are silent and the reporter is `dot`. Override with `VITEST_LOG_LEVEL=normal|quiet|verbose`.

## Patterns

**Mock the API client, not `fetch`** (except in `authStore`, which uses `fetch` directly):

```typescript
import { api } from '../../utils/api'

vi.mock('../../utils/api', () => ({
  api: { cafes: { getAll: vi.fn() } },
}))

vi.mocked(api.cafes.getAll).mockResolvedValueOnce({ cafes: [] })
```

**Define mocks inside the `vi.mock()` factory.** `vi.mock` is hoisted, so referencing a variable declared above it fails with *"Cannot access 'X' before initialization"*. Use `vi.hoisted()` if you need a shared reference.

**Feature flags:** mock the hook the component reads, e.g.

```typescript
vi.mock('../../hooks/useFeatureToggle', () => ({ getCurrentEnvironment: () => 'production' }))
```

**Leaflet:** mock `leaflet` inline and return chainable objects (`mockReturnThis()`); see `components/__tests__/MapView.test.tsx`.

**Zustand persistence** is async: `await waitForPersistence()` before asserting on storage.

**User interactions:** use `userEvent` (it wraps `act()`); for async effects use `await waitFor(...)` or `findBy*` queries.

**Queries:** prefer accessible queries (`getByRole`, `getByLabelText`) over test IDs or class names.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| *Cannot access 'X' before initialization* | Move the value into the `vi.mock` factory or `vi.hoisted()` |
| *Expected spy to be called* | Missing `await` / `waitFor` |
| Storage assertion fails | `await waitForPersistence()` |
| *Module does not provide export* | Mock shape or relative path doesn't match the real module |
| *Update not wrapped in act(...)* | Use `userEvent` or wrap updates in `act()` |
