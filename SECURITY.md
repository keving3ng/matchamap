# MatchaMap Security Policy

## Reporting a vulnerability

Please report security issues privately. **Do not** open a public GitHub issue.

1. Email **security@matchamap.com** (backup: admin@matchamap.com) with reproduction steps.
2. We acknowledge within 24 hours and give a fix timeline within 72 hours.

| Severity | Examples | Fix target |
|----------|----------|-----------|
| Critical | Auth bypass, data breach, remote code execution | 24 hours |
| High | Privilege escalation, SQL injection, XSS | 1 week |
| Medium | Information disclosure, CSRF, session fixation | 1 month |
| Low | Misconfiguration, minor leakage | When convenient |

## How the app is protected

**Accounts.** Only editors have accounts; there is no public sign-up. Admins are created with `cd backend && npm run create-admin`. Passwords are hashed with PBKDF2 (100,000 iterations, SHA-256, random salt).

**Tokens.** JWTs (HS256) are stored in `httpOnly` cookies, never in JS-readable storage. Access tokens last 1 hour (24 hours for admins), refresh tokens 7 days (30 days for admins). Logout deletes the session row. Every `/api/admin/*` route checks the admin role (`backend/src/middleware/auth.ts`), and admin writes are recorded in `admin_audit_log`.

**Input.** Request bodies are validated with Zod (`backend/src/validators`, `backend/src/utils/validation.ts`). Queries go through Drizzle or bound parameters. Rich text rendered in the browser goes through DOMPurify (`frontend/src/utils/sanitize.ts`).

**Rate limits** (per IP, per minute, in-memory per Worker isolate): auth 200, writes 100, public reads 500. Cloudflare's DDoS protection sits in front.

**Transport and headers.** HTTPS is enforced in production with HSTS (1 year). Responses carry `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` and a `default-src 'none'` CSP (`backend/src/middleware/securityHeaders.ts`). CORS only allows origins in `ALLOWED_ORIGINS`.

**Secrets.** No secrets in code or config. Set `JWT_SECRET` and `GOOGLE_PLACES_API_KEY` with `npx wrangler secret put`.

## Known limitations

- Rate-limit counters reset when a Worker isolate restarts. Cloudflare's edge protection is the backstop.
- No CSRF tokens; `SameSite=Lax` cookies and an `Origin` check on admin and auth writes are the mitigation.
- Login timing may allow user enumeration; rate limiting reduces the impact.

## Before a production deploy

```bash
npm audit --audit-level=high
npm run typecheck
npm test && (cd backend && npx vitest run)
```

Check that `ALLOWED_ORIGINS` lists only production domains and that the secrets above are set.
