# Test audit — MAP-10 (2026-12-06)

The rules that came out of this audit are in [`CLAUDE.md` → Testing rules](../../CLAUDE.md#testing-rules-anti-bloat--must-follow). The guard is `npm run test:budget`.

## Before / after

| Metric | Before | After |
|---|---|---|
| Test files (all, incl. off-CI `tests/` and `.bak2`) | 59 | 38 |
| Test code LOC (`scc`, code lines) | 9,740 | 2,921 |
| Test cases run by CI: frontend / backend | 550 / 44 | 238 / 26 |
| Off-CI cases (Playwright e2e/perf, integration) | 54 | 0 |
| Frontend suite wall time (`npm test`) | 42.8 s | 30.5 s |
| Backend suite wall time (`vitest run`) | 20.7 s | 15.9 s |

## Removed by the coordinator (whole files)

| File | Cases | Reason |
|---|---|---|
| `tests/e2e/review-submission.spec.ts` | 9 | Tests reviews/photo upload/moderation. Those features and the `/api/reviews` routes are gone (out of scope). Dead code. |
| `tests/e2e/cafe-discovery.spec.ts` | 6 | Needs `data-testid`s that don't exist (only 4 testids in the app), plus check-ins/reviews, which were removed. It cannot pass and never ran in CI. |
| `tests/e2e/auth-flow.spec.ts` | 7 | Covers public registration, password reset and profile. Those are out of scope (admin-only auth), and the selectors don't exist. Never ran in CI. |
| `tests/performance/load-testing.spec.ts` | 7 | Tests the activity feed, leaderboard and photo upload, all removed. Never ran in CI. |
| `tests/integration/api-reviews.spec.ts` | 9 | Calls the removed `/api/reviews` routes. |
| `tests/integration/database-constraints.spec.ts` | 8 | Tests constraints through the removed reviews/check-in API. |
| `tests/integration/api-auth.spec.ts` | 8 | Stale contract: it expects `token` in the JSON body (tokens now go in httpOnly cookies) and a `/auth/delete-account` route that doesn't exist. It needs a live server and never ran in CI. See the follow-up below. |
| `backend/src/routes/__tests__/events.test.ts.bak2` | — | Backup copy that never ran. |
| `frontend/src/components/__tests__/AdminPage.test.tsx` | 10 | Tests a fake `AdminPage` defined inside the test file, so it could never fail. |
| `frontend/src/utils/__tests__/cafeFieldHelpers.test.ts` | 12 | Tests a copy of `getMissingFields` written inside the test; no production function by that name exists. The real behaviour (0/false fields don't count as missing) is now covered in `CafeManagementPage.test.tsx`. |
| `frontend/src/hooks/__tests__/usePassportMigration.test.ts` | 11 | Dead code: nothing imports `usePassportMigration`. |
| `frontend/src/components/passport/__tests__/PassportMigrationModal.test.tsx` | 14 | Dead code: nothing imports `PassportMigrationModal`. |
| `frontend/src/hooks/__tests__/useSwipeGesture.test.ts` | 5 | Dead code: nothing imports `useSwipeGesture`. |
| `frontend/src/hooks/__tests__/useDistanceCalculation.test.ts` | 10 | Dead code: nothing imports `useDistanceCalculation`. |
| `frontend/src/components/__tests__/CitySelector.test.tsx` | 6 | Dead code: nothing renders `CitySelector`. |

Also removed: the `test:e2e*`, `test:integration*` and `test:all-comprehensive` scripts, `playwright.config.ts`, `vitest.integration.config.ts`, the `@playwright/test` dependency, `docs/E2E_TESTING_GUIDE.md`, and the committed `test-report.junit.xml` artifact (now gitignored).

## Per-file audit (CI suites)

### MAP-10 fork A: store and hook tests

**Totals: 203 → 70 tests across 16 files (2 files deleted).** Mutation checks: making the locationStore expiry a no-op fails the new expiry test. Removing the cityStore availability check fails the new setCity test. The old setCity test never exercised the blocking branch, because the city it tried to block was already selected.

| file | before | after |
|---|---|---|
| stores/locationStore | 33 | 8 |
| stores/uiStore | 32 | 0 (file deleted) |
| stores/authStore | 22 | 15 |
| stores/cafeStore | 17 | 2 |
| stores/cityStore | 7 | 3 |
| stores/dataStore | 6 | 5 |
| stores/adminStore | 6 | 2 |
| stores/visitedCafesStore | 6 | 3 |
| hooks/useRouteVisualization | 15 | 8 |
| hooks/useLazyData | 13 | 5 |
| hooks/useAppFeatures | 12 | 6 |
| hooks/useVisitedCafes | 10 | 0 (file deleted) |
| hooks/useFeatureToggle | 7 | 4 |
| hooks/useGeolocation | 5 | 3 |
| hooks/useLeafletMap | 3 | 2 |
| hooks/useCafeSelection | 9 | 4 |

##### stores/locationStore.test.ts (rewritten)
| test (before) | action | reason |
|---|---|---|
| initialization ×5 (restore valid / not restore expired / corrupted / missing timestamp / init null) | rewritten → `rehydration` ×3 (fresh <1h restored, ≥1h dropped+removed, corrupted ignored) | The old tests only checked initial state or the values they had just set with `setState`, so they could never fail and never touched `getItem` or the expiry logic. The new ones go through `persist.rehydrate()`. |
| setCoordinates ×5 | merged → 1 (clears error+loading) | Plain setter checks (null, update, all properties) are duplicates. The persist assertion moved to the persistence test. |
| setError ×4, setLoading ×3, setPermission ×3 | merged → 1 (setError clears loading, keeps coords) | setLoading and setPermission are trivial setters |
| clearLocation ×2 | merged → 1 (keeps permission) | duplicate |
| persistence ×5 | rewritten → 2 (only coordinates are persisted, with a timestamp; setItem errors are swallowed) | The removeItem-error and expired-on-next-access tests are covered by rehydration |
| edge cases ×4, subscriptions ×2 | removed | They test extreme values, rapid updates and subscriber notification, which is Zustand behaviour or tests that can't fail |

##### stores/uiStore.test.ts (deleted, 32 tests)
| test | action | reason |
|---|---|---|
| all 32 | removed | The store has 3 one-line `set` setters. The tests cover trivial setters (zero/negative IDs, special characters, long strings), Zustand subscriptions and re-render behaviour. |

##### stores/authStore.test.ts (rewritten, 22 → 15)
| test (before) | action | reason |
|---|---|---|
| initialization ×2, persistence "handle state changes" | removed / rewritten → "persists only user and isAuthenticated" | The old tests asserted initial or self-set state and could never fail. The new test checks `partialize`, so error and loading state are never written to storage. |
| login ×6 | merged → success (loading flag, `credentials: 'include'`, body) + `it.each` failure ×3 (server message, fallback message, network error) | Two error tests were duplicates. "Correct API request" was folded into the success test. |
| register ×2 | kept (compacted) | Auto-login after register, and failure stores the error without logging in |
| logout ×3 | merged → 1 | Clear-state, call-endpoint and endpoint-failure tests were near-duplicates |
| clearAuth | kept | Clears state without calling the server (path used on 401/403) |
| refreshAccessToken ×3 | merged → success + `it.each` (rejected, network) → logs out | "Return false" and "logout" were duplicates |
| getCurrentUser ×3 | kept as 3: sets user, retries once after a refresh, logs out when both calls fail | Retry order is now asserted. The old "failed request" test only checked that a mock was called. |
| clearError | removed | trivial setter |

##### stores/cafeStore.test.ts (rewritten, 17 → 2)
| test (before) | action | reason |
|---|---|---|
| all 17 | rewritten → 2 | The old file mocked `calculateCafeDistances` (the core of the store), called `_recalculateCafes` directly, and set fields that don't exist (`address`, `permissionState`). The new tests use the real distance util and drive changes through dataStore and locationStore subscriptions: all cities shown with null distances when there's no location, and distances added when coordinates are set and removed when cleared. Removed: initial state, selectedCafe setter, lat/lng "missing" variants, mutation, and the "large number" performance test. |

##### stores/cityStore.test.ts (7 → 3)
| test | action | reason |
|---|---|---|
| defaults to toronto | removed | initial state only |
| CITIES has expected keys | removed | tests a constant |
| getCity reflects selection | removed | trivial lookup |
| persists selection | removed | Zustand persist behaviour on a UI preference |
| setCity allowed/blocked | rewritten | **The old test never exercised the blocking branch.** The new test fails if the availability check is removed (mutation-checked). |
| loadAvailableCities ×2 | kept | Maps cities, falls back to the first available city, falls back to all cities on error |

##### stores/dataStore.test.ts (6 → 5)
| test | action | reason |
|---|---|---|
| initializes empty | removed | initial state only |
| other 5 | kept | Caching and bust-cache behaviour, filter passing, error recording, events, fetchAll |

##### stores/adminStore.test.ts (6 → 2)
| test | action | reason |
|---|---|---|
| defaults/restores, setAdminModeActive persists, persists combined, two hooks same store | removed | Initial state, trivial setters, and Zustand persist and shared-store behaviour |
| override set/clear/clearAll; applyEnvironmentSettings replaces | kept (compacted) | Only non-trivial logic: clearing one override leaves the others in place, and applying settings replaces existing overrides |

##### stores/visitedCafesStore.test.ts (6 → 3)
| test | action | reason |
|---|---|---|
| starts empty | removed | initial state |
| lists independent | removed | duplicate of the clearAll-keeps-other-list assertions |
| shared store across hooks | removed | Zustand behaviour |
| visited ops, stamp ops, persists to `matchamap-visited-cafes` | kept | Dedupe and toggle logic, plus the storage key contract for users' saved passport data |

##### hooks/useRouteVisualization.test.ts (15 → 8)
| test | action | reason |
|---|---|---|
| initialize default state | removed | initial state and `typeof fn` checks |
| set loading state, multiple rapid loads, distance correctly, different precision | removed | Duplicates, or tests that can't fail (precision and distance tests only checked that a route loaded) |
| cache ×3 (same cafe, >50m invalidates, different cafe) | merged → `it.each` ×3 | Table-driven. A <50m move is now explicitly checked to reuse the cache. |
| error ×2 (Error and non-Error) | merged → `it.each` ×2 | table-driven |
| clearRoute ×2, clear error on new load | merged → 1 | duplicates |
| load success, toggle | kept | |

##### hooks/useLazyData.test.ts (13 → 5)
| test | action | reason |
|---|---|---|
| fetched / not fetched | merged → `it.each` ×2 | |
| isFetched→false refetches, →true no refetch | merged → 1 | |
| sync throw, async reject | merged → `it.each` ×2 | Both now assert the error is logged, not just "doesn't throw" |
| fn ref changes ×2, async fn, multiple instances, boolean values, stable ref, void/Promise types | removed | They test React `useEffect` dependency semantics and TypeScript types, or duplicate the cases above |

##### hooks/useAppFeatures.test.ts (12 → 6)
| test | action | reason |
|---|---|---|
| all 12 | rewritten → `it.each` ×6, flag→field mapping | The old tests asserted mock call arguments, object shape, "rapid changes" and "errors gracefully", all pinned to the mocks. The one real risk is wiring a field to the wrong flag. Each row enables one flag and asserts that exactly one field is true. |

##### hooks/useVisitedCafes.test.ts (deleted, 10 tests)
| test | action | reason |
|---|---|---|
| all 10 | removed | The hook is a one-line passthrough (`return useVisitedCafesStore()`). All behaviour is covered by visitedCafesStore.test.ts. The localStorage error tests only checked initial state. |

##### hooks/useFeatureToggle.test.ts (7 → 4)
| test | action | reason |
|---|---|---|
| isFeatureEnabled, getEnabledFeatures | removed | **dead code**: neither is imported outside the tests (follow-up: delete them in MAP-9) |
| getCurrentEnvironment | removed | Same `getEnvironment()` branch as "reads YAML by environment" |
| reads YAML, admin overrides, admin environment, unknown key | kept | |

##### hooks/useGeolocation.test.ts (5 → 3)
| test | action | reason |
|---|---|---|
| initialize default state | removed | initial state |
| clear location data | removed | Delegates to `locationStore.clearLocation`, which locationStore tests cover. The old test also asserted on already-empty state, so it couldn't fail. |
| success, permission denied, unsupported browser | kept | |

##### hooks/useLeafletMap.test.ts (3 → 2)
| test | action | reason |
|---|---|---|
| returns ref and control functions | removed | `typeof fn` checks |
| no container → no throw, survives unmount | kept | Crash guards for map controls called before mount |

##### hooks/useCafeSelection.test.tsx (9 → 4)
| test | action | reason |
|---|---|---|
| initialize null, empty array, without distanceInfo | removed | initial state and duplicates of the "as-is" branch |
| updates when cafesWithDistance changes | removed | duplicate of "latest distance info" |
| slug with spaces | removed | same branch as the viewDetails test |
| latest distance info, as-is when missing, pin click, viewDetails | kept | |

### Fork B — component tests (frontend/src/components)

Summary: 16 files, **186 → 95 tests**. 1 file deleted (ContentContainer). Gaps found during the audit got new guards: the App coming-soon gate, the Header menu-off (prod) branch, cafe-delete confirmation, real city filtering, past-events loading/errors and the View Cafe navigation.

| File | Before | After |
|---|---|---|
| BottomNavigation.test.tsx | 23 | 14 (3 tables) |
| EventsView.test.tsx | 20 | 9 |
| Header.test.tsx | 19 | 10 |
| ComingSoon.test.tsx | 14 | 7 |
| AdminWrapper.test.tsx | 11 | 8 |
| AboutPage.test.tsx | 11 | 2 |
| ContentContainer.test.tsx | 8 | 0 (file deleted) |
| MapView.test.tsx | 7 | 4 |
| ContactPage.test.tsx | 5 | 3 |
| PassportView.test.tsx | 3 | 4 (1 table of 3 rows + 1) |
| App.test.tsx | 3 | 5 (1 table) |
| ListView.test.tsx | 2 | 2 |
| DetailView.test.tsx | 2 | 2 |
| auth/LoginForm.test.tsx | 20 | 5 |
| admin/StatsPage.test.tsx | 17 | 9 |
| admin/CafeManagementPage.test.tsx | 12 | 11 |
| **Total** | **186** | **95** |

#### BottomNavigation.test.tsx
| test (before) | action | reason |
|---|---|---|
| highlight active map/list/events/passport view; not highlight on detail view; handle unknown pathname; determine current view from various paths | merged | One `it.each` table of pathname → active tab. It adds `/admin/cafes` (a known route, not a detail page). |
| navigate to map/list/events/passport when clicking | merged | One `it.each` table of tab → navigate path. |
| render all buttons when enabled; not render feed (×3 duplicates); not render events/passport when disabled; only map+list when all disabled | merged | One `it.each` table of flags → visible tabs. The feed tests were triplicates and test a feature that no longer exists. |
| stroke width active/inactive; font weight active/inactive | removed | Styling detail. Active state is already covered by the highlight table. |
| padding for admin banner dev/prod | removed | Inline-style implementation detail (CSS calc). |
| accessible with proper button roles | removed | Framework behaviour. A `<button>` always has the button role. |

#### EventsView.test.tsx
| test (before) | action | reason |
|---|---|---|
| loading skeleton when loading & no items; empty state; no skeleton when items present & loading | merged | One `it.each` over loading × items. |
| featured badge for featured; no badge for non-featured | merged | One test: only featured events get the badge. |
| render header; render event items; images; all details; descriptions; icons; articles semantic HTML; minimal data; special chars; long descriptions; empty strings; heading structure | removed | Static copy and prop echo. React renders props, so these never fail. The old file also mocked COPY, the UI components and the utils, so it tested its own mocks. |
| different styling / gradient for featured; responsive layout classes | removed | CSS class assertions. |
| — | added | View Details tracks the click and navigates to `/events/:id`. View Cafe appears only when the event has a `cafeId` and navigates with state. Past events load on demand. Past-events network and generic errors show the right message. None of these had a test before. |

#### Header.test.tsx
| test (before) | action | reason |
|---|---|---|
| render logo and title; render social links; accessible ARIA labels; render menu button | removed | Static markup or copy. The old file also mocked COPY. The social links point to fixed constants. |
| show back button on detail; not show on map; determine current view from pathname | merged | One test: the back button shows only on `/cafe/*`. The old pathname test covered the dead `/feed` route. |
| back button click from homepage; browser back otherwise | merged | `it.each` of referrer → navigate target. |
| navigate home when clicking logo | kept | |
| toggle menu dropdown; show sign in when not authenticated; navigate to login; navigate to about; navigate to contact; close menu after navigation | merged | One `it.each`: each menu item navigates and closes the menu. |
| show user options when authenticated; logout when clicking sign out | merged | One test: a signed-in user sees Sign Out, not Sign In, and logout plus navigate run. |
| close menu when clicking outside | kept | |
| — | added | With the menu disabled (the prod config), inline About and Admin buttons appear and navigate, and Admin hides once authenticated. This prod branch had no test before. |

#### ComingSoon.test.tsx
| test (before) | action | reason |
|---|---|---|
| render title and emoji; render email form initially; proper accessibility attributes | removed | Static markup. |
| handle email submission; clear email after successful submission | merged | One test: a valid email calls the API and shows the confirmation. |
| handle email validation; handle empty email submission | merged | `it.each` over invalid emails → no API call. It uses the real `isValidEmail` (the old file mocked it with a copy of the regex). It uses `fireEvent.submit` so the component's own check runs. |
| show loading state during submission | kept | Rewritten to be shorter. |
| handle API error gracefully | kept | Now also asserts the form stays usable and no confirmation shows. |
| show password field on emoji click; toggle password visibility; focus password input; correct password; clear on incorrect | merged | `it.each` of correct and wrong password. Each case covers revealing the field, unlocking, and clearing on a wrong password. Autofocus is browser behaviour. |

#### AdminWrapper.test.tsx
| test (before) | action | reason |
|---|---|---|
| children without banner (prod, anon); banner in dev+admin mode; banner when authenticated admin; render children when banner shown; show admin panel button; show logout button | merged | One `it.each` gate table. It adds a missing security case: a signed-in non-admin sees no banner. |
| navigate to admin when admin panel clicked | kept | Now also asserts the `ENABLE_ADMIN_PANEL` and `ENABLE_MENU` overrides. |
| handle logout click | kept | |
| show switch to dev button; switch to dev mode when clicked | merged | One test. |
| show feature override count | removed | Cosmetic dev-only pluralised label. |

#### AboutPage.test.tsx
| test (before) | action | reason |
|---|---|---|
| header; hero; mission; rating system; evaluation criteria; reviewer; coverage area; heading structure | removed | Static copy that changes with content edits. These tests broke on wording changes but guarded no behaviour. |
| styling classes; responsive layout classes | removed | CSS class assertions. |
| render social media links | rewritten | `it.each` over Instagram and TikTok. Each checks the vivisual.diary href, `target=_blank` and `rel=noopener` (security). This is the product contract for promoting the backer. |

#### ContentContainer.test.tsx (deleted)
| test (before) | action | reason |
|---|---|---|
| all 8 (renders children, default/custom maxWidth, className, combos, responsive, is a div) | removed | A 10-line presentational wrapper. Every test checked Tailwind class strings or React rendering children. |

#### MapView.test.tsx
| test (before) | action | reason |
|---|---|---|
| renders map container | removed | Matched an inline style string, an implementation detail. |
| renders zoom controls | removed | Static markup. |
| shows clear filters control when drink type selected | removed | Covered by "clears drink type…", which clicks that button and so needs it to be present. |
| shows mobile popover; no clear-filters when inactive; clears drink type; clears local quick filters | kept | |

#### ContactPage.test.tsx
| test (before) | action | reason |
|---|---|---|
| render contact form | removed | Static markup. |
| handle form validation | rewritten | The old test only asserted the submit button exists, so it could never fail. It now checks that a submit without a subject does not call the API. |
| handle form submission; show loading state during submission | merged | One test: sending state → payload → success. |
| handle API errors gracefully | kept | Uses a shared `fillForm` helper. |

#### PassportView.test.tsx
| test (before) | action | reason |
|---|---|---|
| renders header and empty progress; shows partial and full progress | merged | `it.each` of stamps → progress. The header copy check was dropped. |
| lists cafes in collection | kept | |

#### App.test.tsx
| test (before) | action | reason |
|---|---|---|
| renders title; renders navigation tabs; starts with map view selected | rewritten | All 3 asserted on the file's own mocked Header and BottomNavigation markup (mock echo), so they could never fail. They are replaced by an `it.each` over App's real logic, the coming-soon gate (prod has `SHOW_COMING_SOON` on). Rows: gate off; anonymous; non-admin user; session-unlocked; admin bypass. |

#### ListView.test.tsx / DetailView.test.tsx
| test (before) | action | reason |
|---|---|---|
| all (2 + 2) | kept | These are the only guards on the core list and detail pages, and already minimal. |

#### auth/LoginForm.test.tsx
| test (before) | action | reason |
|---|---|---|
| render all fields; email attributes; password attributes; proper form structure; label associations; button types | removed | Static markup and HTML attributes (framework behaviour). |
| switch-to-register shown with callback; hidden without; calls handler | merged | One test. |
| login with sanitized email and password; trim email; clear error on submit; onSuccess after login; not call onSuccess if not provided | merged | One test: clearError, then login with trimmed email and the password unchanged, then onSuccess. The old file mocked `sanitizeText` as identity, so the sanitizer call was untested anyway. |
| handle login failure gracefully | kept | Asserts onSuccess is not called. |
| disable inputs when loading; loading text | merged | One test. |
| show AlertDialog when error; not show when no error | merged | One test showing the store error. The old file mocked AlertDialog, so it tested the mock. |
| prevent submission with empty fields | removed | Native `required` handling, which is browser or framework behaviour. |

#### admin/StatsPage.test.tsx
| test (before) | action | reason |
|---|---|---|
| skeleton while loading | removed | Asserted only that a `max-w-7xl` container exists, so it could never fail. |
| error dialog; retry after error | merged | One test. |
| empty state | kept | |
| summary cards; CTR; demand; all rows; fetch on mount | merged | One test of totals and per-row CTR (`20.0%`). The old CTR test matched any `\d.\d%` and the demand test only checked that a table exists, so neither could fail. Fetch-on-mount is implied by any data showing. |
| sort by views default; toggle same header; sort by directions; sort by check-ins | merged | `it.each` of header clicks → first row. The fixture now gives each column a different leader. Before, Cafe C led every column, so the directions and check-ins sort tests could not fail. |
| mobile grid layout; scrollable table | removed | Layout classes or "some label exists". |
| zero views (division by zero) | kept | Also asserts no NaN. |
| missing optional fields | removed | Its fixture has no nulls, so it duplicates "all rows". |
| — | — | Removed the icon mock (not needed). |

#### admin/CafeManagementPage.test.tsx
| test (before) | action | reason |
|---|---|---|
| renders nothing when all fields present; shows indicator when missing | merged | One test. It also covers 0/false as present values (`ambianceScore: 0`), which replaces the deleted `utils/cafeFieldHelpers.test.ts`. That file tested a copy of this logic. |
| shows tooltip on hover; toggles on click; closes on outside click | merged | One test: tap opens, outside click closes (mobile-first). Hover is desktop-only, and "toggles on click" duplicated the first half of the outside-click test. |
| filters by search; filters by city | merged | `it.each`. The city test could not fail before, because both fixtures were in Toronto. One fixture is now in Montreal. |
| add / edit / drinks open their panels | merged | `it.each`. |
| loading state; empty state | merged | One test. |
| — | added | Delete needs `confirm()`: cancel → no API call, confirm → `api.cafes.delete(id)`. This guard on a destructive action had no test before. |

Verified: `npx vitest run` on the 15 remaining files → 95 passed. `npm run typecheck` passes. ESLint is clean on the changed test files.

### Fork C: utils, ui and backend route tests

Scope: 12 files in total: 9 frontend, plus the backend cities, cafes and imageProcessing tests. `scc` code LOC fell from 1,464 to 649. Test cases (each vitest case, `it.each` rows included) fell from 145 to 99. Frontend 101 → 73, backend 44 → 26.

Note: some counts rose because copy-pasted tests were merged into `it.each` tables. Each table row is still one case, but the code is much smaller.

#### frontend/src/utils/__tests__/hoursFormatter.test.ts (20 → 28 cases, 253 → ~85 lines)
| test (before) | action | reason |
|---|---|---|
| parseTime 12-hour conversion ×5 (12 PM, 12 AM, 1 PM, before open, after close) | merged | rows in one `isCurrentlyOpen` table; the 12 PM/12 AM rows are kept and labelled as a parsing regression |
| dash variations ×4 (en, em, hyphen, minus) | merged | rows in the same table |
| midnight-spanning, multiple ranges (each had 3 asserts in one test) | merged | split into 6 table rows, so a failure names the exact case |
| "Closed", unparseable time, wrong separator | merged | table rows |
| returns null for invalid hours data | merged | `it.each` over null/undefined/''/bad JSON |
| formatHoursCompact Monday / Sunday | merged | one `it.each`; now also checks `allHours` |
| formatHoursCompact invalid JSON / empty array / null-undefined | merged | one `it.each` |

#### frontend/src/utils/__tests__/distance.test.ts (20 → 17 cases)
| test (before) | action | reason |
|---|---|---|
| haversine downtown→Yorkville, same coords, Sydney→London | kept | tightened (`toBeCloseTo`, upper bound added) |
| getDistanceInfo comprehensive | removed | it only checked `toContain('km')`-style output; formatting is covered by the formatDistance and walkTime tables, and the call is covered through calculateCafeDistances (formattedKm is asserted) |
| formatDistance ×4 | merged | one `it.each` table |
| calculateWalkTime ×4 | merged | one `it.each` table |
| calculateCafeDistances add info / preserve props | merged | one test: ids are kept, km and formattedKm are asserted |
| calculateCafeDistances no user location | kept | |
| sortCafesByDistance ×2, findNearestCafe ×3 | removed | dead code: the only caller is `hooks/useDistanceCalculation.ts`, which nothing imports |

#### frontend/src/utils/__tests__/deviceDetection.test.ts (18 → 7 cases)
`deviceDetection.ts` is live: ListView and MapView import `getLocationRequestAdvice` and `getOptimalGeolocationOptions`, and nothing else.
| test (before) | action | reason |
|---|---|---|
| isIOS ×4, isIOSSafari ×3, isAndroid ×2, isMobile ×3 | removed | internal helpers that no production code calls directly; every branch is still exercised through the two public functions below |
| getLocationRequestAdvice ×4 | merged | `it.each` over the iOS Safari, iOS Chrome, Android and desktop user agents |
| getOptimalGeolocationOptions ×2 | merged | `it.each` with an Android row added (it covers the isAndroid → mobile branch) |

#### frontend/src/utils/__tests__/mapMarkers.test.ts (9 → 10 cases)
| test (before) | action | reason |
|---|---|---|
| default / selected / visited / selected+visited | merged | `it.each` state table (colour, pulse, checkmark; selected beats visited) |
| score badge tiers | merged | `it.each` per tier; now also checks the one-decimal score text |
| "include all essential marker elements" | removed | pinned to CSS classes (`w-10 h-10`, `hover:scale-110`, …), not behaviour |
| createUserLocationMarker ×3 | removed | static HTML string with no branches; only CSS-class assertions |
| (new) no score → no badge; upcoming-event indicator only when flagged | added | untested branches, cheap |

#### frontend/src/utils/__tests__/metrics.test.ts (4 → 4)
| all | kept | small and already behaviour-focused |

#### frontend/src/components/ui/__tests__/Button.test.tsx (9 → 5 cases)
| test (before) | action | reason |
|---|---|---|
| PrimaryButton renders and handles click | kept | |
| is disabled when disabled/loading + does not fire onClick | merged | `it.each` [disabled, loading]: disabled and no click |
| merges className and supports submit type | removed | prop passthrough (framework behaviour) |
| SecondaryButton click, TertiaryButton renders | removed | the same passthrough as PrimaryButton, so a duplicate |
| IconButton labeled and clickable | kept | the aria-label contract |
| IconButton hides badge while loading | kept | branch logic |
| FilterButton toggles active styling | removed | asserted nothing after the toggle; FilterButton has no production usages |

#### frontend/src/components/ui/__tests__/Badge.test.tsx (9 → 0, file deleted)
| all 9 | removed | ScoreBadge, DrinkScoreBadge, FeatureBadge and NotificationBadge have no production usages (dead code). StatusBadge (used in WaitlistPage) tests only checked that children render or className merges, which is trivial |

#### frontend/src/components/ui/__tests__/AlertDialog.test.tsx (7 → 2 cases)
| test (before) | action | reason |
|---|---|---|
| calls primary and secondary actions | kept | |
| omits buttons when no actions + renders title and message | merged | one test |
| React node message / custom icon, merges className | removed | trivial rendering and passthrough |
| InfoCard ×2 | removed | InfoCard has no production usages (dead code) |

#### frontend/src/components/ui/__tests__/Skeleton.test.tsx (6 → 0, file deleted)
| all 6 | removed | presentational placeholders; every assertion was on CSS classes or styles. CafeCardSkeleton and DetailPageSkeleton are unused in production |

#### backend/src/routes/__tests__/cities.test.ts (10 → 4 cases, ~5 s → ~2 s)
| test (before) | action | reason |
|---|---|---|
| returns all cities with counts + order by count desc | merged | one test asserts the exact ordered `[{city, cafe_count}]` |
| empty array when no cafes | removed | covered by the soft-delete test (a city with only deleted cafes drops out) |
| exclude soft-deleted from counts + not return cities with only deleted | merged | one test |
| cache headers | kept | contract |
| database errors → 500 | kept | |
| cities with special characters | removed | the route does no special handling; this exercises SQLite or Drizzle, not our code |
| "prevent SQL injection" | removed | the route takes no user input; the test sent a plain GET and checked that the table exists, so it could never fail |
| "concurrent requests efficiently" | removed | 10 identical GETs with no shared state and no timing assertion; slow theatre |

#### backend/src/routes/__tests__/cafes.test.ts (24 → 22 cases)
| test (before) | action | reason |
|---|---|---|
| empty list when no cafes | removed | the response shape (`total`, `hasMore`) is covered by pagination; the empty case by soft-delete exclusion |
| respect maximum limit | removed | asserted only HTTP 200 with zero rows, so it could never fail |
| 401 without auth ×3 (POST/PUT/DELETE) | merged | `it.each` table under "admin write routes" (security control kept) |
| PUT 404, DELETE 404 | merged | `it.each` table |
| everything else (list with drinks and score, city filter, invalid city 400, pagination, cache headers, soft-delete exclusion, GET by id, 404, 400 invalid id, 404 soft-deleted, create, 400 missing fields, 400 invalid city, 409 duplicate slug, restore soft-deleted, update, soft delete) | kept | each is the only guard on its route behaviour |

#### backend/src/utils/__tests__/imageProcessing.test.ts (10 → 0, file deleted)
| all 10 | removed | dead code: no route or module imports `utils/imageProcessing.ts`. Photo uploads are out of scope (see SIMPLIFICATION_PLAN) |

Follow-up (outside fork C's scope, source not touched): dead source to delete in MAP-9 includes `backend/src/utils/imageProcessing.ts`, `frontend/src/hooks/useDistanceCalculation.ts`, `sortCafesByDistance`/`findNearestCafe` in `utils/distance.ts`, the unused Badge variants, InfoCard, FilterButton, CafeCardSkeleton and DetailPageSkeleton, plus the `isIOS`/`isAndroid`/`isMobile` exports.
