import { describe, it, expect, beforeEach } from 'vitest';
import { env } from 'cloudflare:test';
import worker from '../../index';
import {
  createTestToken,
  cleanupTestData,
  seedTestData,
  mockAdminUser,
} from '../../test/utils';
import { createAuthCookie } from '../../utils/cookies';

async function importCafeFrom(origin: string): Promise<Response> {
  const token = await createTestToken(mockAdminUser);
  const request = new Request('https://api.matchamap.club/api/admin/import/cafes', {
    method: 'POST',
    headers: {
      Origin: origin,
      'Content-Type': 'text/plain',
      Cookie: `access_token=${token}`,
    },
    body: JSON.stringify({ cafes: [] }),
  });
  return worker.fetch(request, env);
}

describe('cross-site writes', () => {
  beforeEach(async () => {
    await cleanupTestData(env);
    await seedTestData(env);
  });

  it('refuses an admin write from another website', async () => {
    const response = await importCafeFrom('https://evil.example');

    expect(response.status).toBe(403);
    expect(await response.text()).toContain('Origin not allowed');
  });

  it('lets an admin write from the site through', async () => {
    const response = await importCafeFrom('https://matchamap.club');

    expect(await response.text()).toContain('Validation failed');
  });

  it('keeps the sign-in cookie on the same site', () => {
    const cookie = createAuthCookie('access_token', 'x', { maxAge: 60 }, {
      ...env,
      ENVIRONMENT: 'production',
      COOKIE_DOMAIN: '.matchamap.club',
    });

    expect(cookie).toContain('SameSite=Lax');
  });
});
