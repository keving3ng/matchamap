# MatchaMap Feature Flags Guide

Flags live in `frontend/src/config/features.yaml`, each with a `dev` and `prod` value. The build picks `prod` when Vite's mode is `production`, otherwise `dev`. Changing a flag needs a frontend deploy.

| Flag | dev / prod | Controls |
|------|-----------|----------|
| `ENABLE_PASSPORT` | off / off | Matcha Passport tab, `/passport` and the detail-page stamp (localStorage only) |
| `ENABLE_ADMIN_PANEL` | on / on | `/admin/*` routes, `/login` and the admin sign-in link. The backend still enforces the admin role. |
| `SHOW_COMING_SOON` | off / off | Password splash page before launch |
| `ENABLE_EVENTS` | on / on | Events tab, `/events`, `/events/:id` |
| `ENABLE_MENU` | on / on | Header hamburger menu |
| `ENABLE_USER_ACCOUNTS` | on / off | Sign-in link in the menu and `/login` (either this or `ENABLE_ADMIN_PANEL` enables them) |
| `ENABLE_CONTACT` | on / off | `/contact` and its menu link |
| `ENABLE_ABOUT` | on / on | `/about` and its menu link |
| `ENABLE_ROUTE_DISPLAY` | off / off | Walking route drawn on the map |

## Using a flag

```tsx
import { useFeatureToggle } from '@/hooks/useFeatureToggle'

const isEventsEnabled = useFeatureToggle('ENABLE_EVENTS')
```

App-level flags are grouped in `useAppFeatures()`. Flag names are type-checked against the YAML keys.

## Adding a flag

1. Add it to `features.yaml` with a comment and both values (or use the `/feature-toggle` skill).
2. Read it with `useFeatureToggle` where the UI branches.
3. Add a row to the table above.

Delete the flag and its branches once a feature is permanently on or removed; flags nobody reads are dead config.

## Admin overrides

Admins can flip flags at runtime for their own browser in **Admin → Settings** (`FeatureTogglesPage`). Overrides are stored in `adminStore` and only apply while admin mode is active. They never affect other users.
