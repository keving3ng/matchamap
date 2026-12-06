import { describe, it, expect, beforeEach } from 'vitest';
import { env } from 'cloudflare:test';
import worker from '../../index';
import { createTestRequest, cleanupTestData, seedTestData, expectJsonResponse } from '../../test/utils';

const addCafe = (city: string, slug: string, deleted = false) =>
  env.DB.prepare(
    `INSERT INTO cafes (name, slug, link, city, latitude, longitude, quick_note, deleted_at)
     VALUES (?, ?, 'https://example.com', ?, 43.65, -79.38, 'Test', ${deleted ? 'CURRENT_TIMESTAMP' : 'NULL'})`
  ).bind(slug, slug, city).run();

const getCities = async (testEnv: typeof env = env) => worker.fetch(createTestRequest('/api/cities'), testEnv);

describe('GET /api/cities', () => {
  beforeEach(async () => {
    await cleanupTestData(env);
    await seedTestData(env);
  });

  it('returns cafe counts per city, ordered by count desc', async () => {
    const cities = { toronto: 3, montreal: 2, vancouver: 1 };
    for (const [city, n] of Object.entries(cities)) {
      for (let i = 0; i < n; i++) {
        await addCafe(city, `${city}-${i}`);
      }
    }

    const response = await getCities();
    expectJsonResponse(response, 200);
    const data = (await response.json()) as { cities: { city: string; cafe_count: number }[] };
    expect(data.cities).toEqual([
      { city: 'toronto', cafe_count: 3 },
      { city: 'montreal', cafe_count: 2 },
      { city: 'vancouver', cafe_count: 1 },
    ]);
  });

  it('ignores soft-deleted cafes and drops cities with none left', async () => {
    await addCafe('toronto', 'to-live');
    await addCafe('toronto', 'to-gone', true);
    await addCafe('montreal', 'mtl-gone', true);

    const data = (await (await getCities()).json()) as { cities: unknown[] };
    expect(data.cities).toEqual([{ city: 'toronto', cafe_count: 1 }]);
  });

  it('is publicly cacheable', async () => {
    const cacheControl = (await getCities()).headers.get('cache-control');
    expect(cacheControl).toContain('public');
    expect(cacheControl).toContain('max-age=');
  });

  it('returns 500 when the database fails', async () => {
    expect((await getCities({ ...env, DB: null } as unknown as typeof env)).status).toBe(500);
  });
});
