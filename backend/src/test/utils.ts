import { SignJWT } from 'jose';
import { expect, describe, beforeEach } from 'vitest';
import { TEST_SCHEMA } from './schema';

// Test data factories
export const mockCafe = {
  id: 1,
  name: 'Test Cafe',
  slug: 'test-cafe',
  link: 'https://example.com',
  address: '123 Test Street',
  latitude: 43.6532,
  longitude: -79.3832,
  city: 'toronto' as const,
  ambianceScore: 8.5,
  chargeForAltMilk: false,
  quickNote: 'Great test cafe',
  review: 'A wonderful place for testing',
  source: 'test',
  hours: 'Mon-Fri 8am-6pm',
  instagram: 'testcafe',
  instagramPostLink: 'https://instagram.com/p/test',
  tiktokPostLink: null,
  images: null,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  deletedAt: null,
};

export const mockDrink = {
  id: 1,
  cafeId: 1,
  name: 'Test Matcha Latte',
  score: 8.5,
  priceAmount: 599, // in cents
  priceCurrency: 'CAD',
  gramsUsed: 3,
  isDefault: true,
  notes: 'A test matcha latte',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
};

export const mockUser = {
  id: 1,
  email: 'test@example.com',
  hashedPassword: '$2a$10$test.hash.here',
  displayName: 'Test User',
  bio: null,
  avatar: null,
  role: 'user' as const,
  isEmailVerified: true,
  emailVerificationToken: null,
  passwordResetToken: null,
  passwordResetExpires: null,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
};

export const mockAdminUser = {
  ...mockUser,
  id: 2,
  email: 'admin@example.com',
  displayName: 'Admin User',
  role: 'admin' as const,
};

const mockEvent = {
  id: 1,
  title: 'Test Event',
  description: 'A test event',
  date: '2024-12-01',
  time: '19:00',
  venue: 'Test Venue',
  link: 'https://example.com/event',
  location: 'Test Location',
  price: '$10',
  featured: false,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
};

const mockCity = {
  id: 1,
  name: 'Toronto',
  key: 'toronto' as const,
  displayName: 'Toronto, ON',
  lat: 43.6532,
  lng: -79.3832,
  zoom: 11,
  isActive: true,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
};

// JWT secret for testing (must match .dev.vars JWT_SECRET)
const TEST_JWT_SECRET = new TextEncoder().encode('dev-secret-change-in-production-use-wrangler-secret');

// Helper to create JWT tokens for testing
export async function createTestToken(user: typeof mockUser | typeof mockAdminUser): Promise<string> {
  return await new SignJWT({
    userId: user.id,
    email: user.email,
    role: user.role,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('2h')
    .sign(TEST_JWT_SECRET);
}

// Helper to create test requests
export function createTestRequest(
  url: string,
  options: RequestInit = {}
): Request {
  const baseURL = 'https://api.matchamap.com';
  return new Request(`${baseURL}${url}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });
}

// Helper to create authenticated requests
export function createAuthenticatedRequest(
  url: string,
  token: string,
  options: RequestInit = {}
): Request {
  return createTestRequest(url, {
    ...options,
    headers: {
      'Cookie': `access_token=${token}`,
      ...options.headers,
    },
  });
}

// Database test helpers

async function initTestDatabase(env: any) {
  // Check if database is already initialized by checking for users table
  try {
    const result = await env.DB.prepare('SELECT name FROM sqlite_master WHERE type="table" AND name="users"').first();
    if (result) {
      // Database already initialized
      return;
    }
  } catch (error: any) {
    // If check fails, proceed with initialization
    console.log('Database check failed, initializing...');
  }

  // Split schema into individual statements
  // Split by semicolon, but keep multiline statements together
  const statements = TEST_SCHEMA
    .split(';')
    .map(stmt => stmt.trim())
    .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'))
    .map(stmt => stmt + ';'); // Re-add semicolon

  // Execute statements sequentially to ensure proper table creation
  for (const statement of statements) {
    if (!statement || statement === ';') continue;

    try {
      await env.DB.prepare(statement).run();
    } catch (execError: any) {
      // Ignore "already exists" and "duplicate" errors
      if (!execError.message?.includes('already exists') &&
          !execError.message?.includes('duplicate column') &&
          !execError.message?.includes('duplicate table') &&
          !execError.message?.includes('duplicate index')) {
        console.error('Schema init error:', execError.message, '\nStatement:', statement.substring(0, 150));
        // Don't throw, continue with next statement
      }
    }
  }
}

export async function cleanupTestData(env: any) {
  // Initialize database schema if not already done
  await initTestDatabase(env);

  // Clean up in reverse dependency order
  // Note: feed_items table was removed in migration 0015
  // Note: cities table never existed - city is a column in cafes table

  // List of tables to clean in dependency order (children first, parents last)
  const tables = [
    'user_activity_stats',
    'drinks',
    'cafe_stats',
    'event_stats',
    'cafes',
    'events',
    'sessions',
    'user_profiles',
    'admin_audit_log',
    'users',
    'waitlist',
  ];

  for (const table of tables) {
    try {
      await env.DB.exec(`DELETE FROM ${table}`);
    } catch (error: any) {
      // Silently ignore "no such table" errors
      if (!error.message?.includes('no such table')) {
        console.warn(`Cleanup warning for table ${table}:`, error.message);
      }
    }
  }
}

export async function seedTestData(env: any) {
  // Note: No cities table - city is a column in cafes table
  // The mockCity data is still available for tests to create cafes with city values

  // Insert test users (using snake_case column names to match schema)
  await env.DB.prepare(`
    INSERT INTO users (id, email, username, password_hash, role, is_email_verified)
    VALUES (?, ?, ?, ?, ?, ?)
  `).bind(
    mockUser.id,
    mockUser.email,
    'testuser', // username field is required in schema
    mockUser.hashedPassword,
    mockUser.role,
    mockUser.isEmailVerified ? 1 : 0 // Convert boolean to integer
  ).run();

  await env.DB.prepare(`
    INSERT INTO users (id, email, username, password_hash, role, is_email_verified)
    VALUES (?, ?, ?, ?, ?, ?)
  `).bind(
    mockAdminUser.id,
    mockAdminUser.email,
    'adminuser', // username field is required in schema
    mockAdminUser.hashedPassword,
    mockAdminUser.role,
    mockAdminUser.isEmailVerified ? 1 : 0 // Convert boolean to integer
  ).run();
}

// Response assertion helpers
export function expectJsonResponse(response: Response, expectedStatus: number = 200) {
  expect(response.status).toBe(expectedStatus);
  expect(response.headers.get('content-type')).toContain('application/json');
}

export async function expectErrorResponse(response: Response, expectedStatus: number, expectedMessage?: string): Promise<any> {
  expect(response.status).toBe(expectedStatus);
  expect(response.headers.get('content-type')).toContain('application/json');

  if (expectedMessage) {
    const data = await response.json() as any;
    expect(data.error).toContain(expectedMessage);
    return data;
  }

  return await response.json() as any;
}