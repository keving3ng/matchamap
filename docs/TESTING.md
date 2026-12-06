# Testing Guide

We keep a 100% pass rate and a **lean** suite. Follow the rules below before adding tests. Suite size is capped by `npm run test:budget` (`scripts/test-budget.json`).

## Testing rules (anti-bloat)

Tests exist to catch regressions. A test that cannot fail, or that fails only when you refactor, costs CI minutes and review time and protects nothing.

1. **Test behaviour through public interfaces**: render the component or call the hook, store or route the way the app does. Don't assert on CSS classes, internal state shape, or which mock was called with the arguments the test just passed in. Never test a copy of the logic or a component defined inside the test file.
2. **One test per behaviour or branch**, not one per prop, string or setter.
3. **Table-driven over copy-paste**: for several inputs to the same behaviour, use `it.each`.
4. **No tests for trivial or framework code**: skip plain setters, constants, static copy, and what React, Zustand, React Router or Vitest already guarantee.
5. **Regression tests name their bug**, e.g. `it('keeps permission on clearLocation (#123)')`.
6. **New tests must fail without the change**: revert the change (or break the code) once and watch the test go red.
7. **Review the suite size when adding many tests**: `npm run test:budget` (runs before the frontend `test`, `test:ci` and `test:coverage` scripts, so locally and in CI) fails if the number of test files, cases or lines goes over `scripts/test-budget.json` (~10% headroom). It also rejects test files outside `frontend/src` and `backend/src`, leftover `*.test.*.bak` copies, and test files that import no project code. If the growth is justified, run `node scripts/check-test-budget.mjs --update` and give the reason in the commit. After deleting tests, run `--update` again so the budget shrinks.
8. **Delete tests with the code they cover**: when a feature or file is removed, remove its tests in the same change.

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
