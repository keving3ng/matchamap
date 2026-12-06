/**
 * City shortcode mapping for URLs
 * Maps full city names to URL-friendly short codes
 */

const CITY_SHORTCODES = {
  toronto: 'tor',
  montreal: 'mtl',
  tokyo: 'tyo',
  kyoto: 'kyo',
  osaka: 'osa',
  'new york': 'nyc',
  mississauga: 'mis',
  scarborough: 'sca',
} as const
type CityName = keyof typeof CITY_SHORTCODES

/**
 * Convert city name to shortcode
 */
function getCityShortcode(city: string): string {
  const normalized = city.toLowerCase() as CityName
  return CITY_SHORTCODES[normalized] || city
}

/**
 * Generate cafe URL path
 * Format: /{city-shortcode}/{cafe-slug}
 */
export function getCafeUrlPath(city: string, slug: string): string {
  const shortcode = getCityShortcode(city)
  return `/${shortcode}/${slug}`
}
