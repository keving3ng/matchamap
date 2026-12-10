/**
 * Shared TypeScript types for MatchaMap
 *
 * These types are used across both frontend and backend to ensure
 * type safety and consistency in the API contract.
 */

// ============================================================================
// DRINK TYPES
// ============================================================================

export interface Drink {
  id: number
  cafeId: number
  name?: string | null // Display name - defaults to "Iced Matcha Latte" if not provided
  score: number // Individual drink score (0-10) - REQUIRED
  priceAmount?: number | null // Price in cents - optional
  priceCurrency?: string | null // Currency code (CAD, USD, JPY) - optional
  gramsUsed?: number | null // Grams of matcha powder used
  isDefault: boolean // The primary drink reviewed/recommended
  notes?: string | null // Specific notes about this drink
  createdAt?: string
  updatedAt?: string
}

// ============================================================================
// CAFE TYPES
// ============================================================================

export interface Cafe {
  // Core identification
  id: number
  name: string
  slug: string

  // Location
  latitude: number
  longitude: number
  link: string // Google Maps link
  address?: string | null
  city: string // toronto, montreal, tokyo (for filtering/navigation only)

  // Ratings
  ambianceScore?: number | null // Cafe ambiance rating (0-10)
  displayScore?: number | null // Calculated from drinks (default OR highest)
  userRatingAvg?: number | null // Aggregated user rating average (0-10 scale)
  userRatingCount?: number // Count of user reviews

  // Menu & Pricing
  drinks?: Drink[] // All drink offerings
  chargeForAltMilk?: number | null // Price charged for alt milk (null if free, 0 if free explicitly)

  // Reviews & Description
  quickNote: string // Short tagline/summary - REQUIRED
  review?: string | null // Full review text
  source?: string | null // Source of cafe info (e.g., "Google", "Instagram", "Friend recommendation")
  reviewSnippets?: ReviewSnippet[] // Search result snippets (only when search is performed)

  // Contact & Social
  instagram?: string | null
  instagramPostLink?: string | null
  tiktokPostLink?: string | null
  hours?: string | null // JSON object from Google Maps API
  images?: string | null // Link/URL to images

  // Metadata
  createdAt?: string
  updatedAt?: string
  deletedAt?: string | null
}

export interface CafeWithDistance extends Cafe {
  distanceInfo?: {
    kilometers: number
    miles: number
    formattedKm: string
    formattedMiles: string
    walkTime: string
  } | null
}

// ============================================================================
// CITY TYPES
// ============================================================================

/**
 * Valid city keys that can be stored in the database
 * These must match the keys in the frontend CITIES constant
 *
 * To add a new city:
 * 1. Add the key here
 * 2. Add city details to frontend/src/stores/cityStore.ts CITIES constant
 * 3. Deploy and admin UI will automatically include the new city
 */
export const VALID_CITY_KEYS = [
  'toronto',
  'montreal',
  'new york',
  'mississauga',
  'scarborough',
  'tokyo',
  'kyoto',
  'osaka',
] as const

export type CityKey = typeof VALID_CITY_KEYS[number]

export function isValidCityKey(value: string): value is CityKey {
  return (VALID_CITY_KEYS as readonly string[]).includes(value)
}

export interface CityWithCount {
  city: string
  cafe_count: number
}

// ============================================================================
// EVENT TYPES
// ============================================================================

export interface Event {
  id: number
  title: string
  date: string // ISO date format
  time: string
  location: string
  venue: string
  description: string
  link?: string | null // Instagram handle or post link
  price?: string | null
  featured: boolean
  published: boolean
  cafeId?: number | null // Optional reference to cafe
  createdAt?: string
  updatedAt?: string
}

export type UserRole = 'admin' | 'user'

export interface User {
  id: number
  email: string
  username: string
  role: UserRole
  lastActiveAt?: string | null
  isEmailVerified?: boolean
  createdAt: string
  updatedAt: string
}

export interface LoginRequest {
  email: string
  password: string
}

// Review snippet for search results (truncated review data)
export interface ReviewSnippet {
  id: number
  content: string
  tags: string[] | null
  overallRating: number
  createdAt: string
}

// ============================================================================
// WAITLIST TYPES
// ============================================================================

export interface Waitlist {
  id: number
  email: string
  referralSource?: string | null
  converted: boolean
  userId?: number | null
  isFlaggedFraud: boolean
  fraudScore: number
  fraudReason?: string | null
  signupIp?: string | null
  createdAt: string
  convertedAt?: string | null
}

export interface WaitlistAnalytics {
  totalSignups: number
  dailySignups: number
  weeklySignups: number
  conversionRate: number
  suspectedFraud: number
}

export interface WaitlistResponse {
  waitlist: Waitlist[]
  total: number
  hasMore: boolean
  analytics: WaitlistAnalytics
}

export interface CafeStats {
  cafeId: number
  views: number
  directions: number
  passportMarks: number
  instagramClicks: number
  tiktokClicks: number
  updatedAt: string
}

// ============================================================================
// ADMIN TYPES
// ============================================================================

export interface CafeFormData extends Omit<Cafe, 'id' | 'createdAt' | 'updatedAt' | 'displayScore' | 'drinks' | 'userRatingAvg' | 'userRatingCount'> {
  id?: number
}

// ============================================================================
// ADMIN ANALYTICS TYPES
// ============================================================================

/**
 * Cafe performance statistics for admin analytics dashboard
 * Combines anonymous metrics (cafe_stats) and authenticated check-ins
 */
export interface CafeStats {
  id: number
  name: string
  city: string
  neighborhood: string
  slug: string
  views: number
  directions_clicks: number
  anonymous_passport_marks: number
  instagram_clicks: number
  tiktok_clicks: number
  authenticated_checkins: number
}
