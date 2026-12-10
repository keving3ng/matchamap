import { generateSlug, type CsvCafe, type CsvDrink } from './csvParser'

type JsonRecord = Record<string, unknown>

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined
}

function optionalNumber(value: unknown): number | undefined {
  return typeof value === 'number' ? value : undefined
}

function nullableString(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

function nullableNumber(value: unknown): number | null {
  return typeof value === 'number' ? value : null
}

interface JsonParseResult {
  cafes: CsvCafe[]
  errors: string[]
}

/**
 * Parse and validate JSON export format
 * Accepts the same format as exported by exportCafes endpoint
 */
export function parseJsonToCafes(jsonText: string): JsonParseResult {
  const errors: string[] = []
  const cafes: CsvCafe[] = []

  try {
    const parsed: unknown = JSON.parse(jsonText)

    // Check if it's an array
    if (!Array.isArray(parsed)) {
      // Maybe it's wrapped in a "cafes" property
      if (isRecord(parsed) && Array.isArray(parsed.cafes)) {
        return validateCafes(parsed.cafes)
      }
      errors.push('JSON must be an array of cafes or an object with a "cafes" array')
      return { cafes, errors }
    }

    return validateCafes(parsed)
  } catch (error) {
    errors.push(`Invalid JSON: ${error instanceof Error ? error.message : 'Unknown error'}`)
    return { cafes, errors }
  }
}

/**
 * Validate array of cafes
 */
function validateCafes(data: unknown[]): JsonParseResult {
  const errors: string[] = []
  const cafes: CsvCafe[] = []

  data.forEach((item, index) => {
    const cafeErrors = validateCafe(item, index)
    if (cafeErrors.length > 0 || !isRecord(item)) {
      errors.push(...cafeErrors)
    } else {
      // validateCafe has checked name, link and quickNote are strings
      const name = String(item.name)
      // Convert to CsvCafe format
      cafes.push({
        name,
        slug: optionalString(item.slug) || generateSlug(name),
        link: String(item.link),
        address: optionalString(item.address),
        latitude: optionalNumber(item.latitude) || 0,
        longitude: optionalNumber(item.longitude) || 0,
        city: optionalString(item.city)?.toLowerCase() || 'toronto',
        ambianceScore: optionalNumber(item.ambianceScore),
        chargeForAltMilk: optionalNumber(item.chargeForAltMilk),
        quickNote: String(item.quickNote),
        review: optionalString(item.review),
        source: optionalString(item.source),
        hours: optionalString(item.hours),
        instagram: optionalString(item.instagram),
        instagramPostLink: optionalString(item.instagramPostLink),
        tiktokPostLink: optionalString(item.tiktokPostLink),
        images: optionalString(item.images),
        drinks: validateDrinks(Array.isArray(item.drinks) ? item.drinks : [], index),
      })
    }
  })

  return { cafes, errors }
}

/**
 * Validate a single cafe object
 */
function validateCafe(cafe: unknown, index: number): string[] {
  const errors: string[] = []

  if (!isRecord(cafe)) {
    errors.push(`Cafe ${index + 1}: Invalid cafe object`)
    return errors
  }

  // Required fields
  if (!cafe.name || typeof cafe.name !== 'string') {
    errors.push(`Cafe ${index + 1}: Missing or invalid "name" field`)
  }

  if (!cafe.link || typeof cafe.link !== 'string') {
    errors.push(`Cafe ${index + 1}: Missing or invalid "link" field`)
  }

  if (!cafe.quickNote || typeof cafe.quickNote !== 'string') {
    errors.push(`Cafe ${index + 1}: Missing or invalid "quickNote" field`)
  }

  // Slug - will be auto-generated if missing, but validate if present
  if (cafe.slug && typeof cafe.slug !== 'string') {
    errors.push(`Cafe ${index + 1}: Invalid "slug" field (must be string)`)
  }

  // City - default to toronto if missing
  if (cafe.city && typeof cafe.city !== 'string') {
    errors.push(`Cafe ${index + 1}: Invalid "city" field (must be string)`)
  }

  // Optional numeric fields
  if (cafe.latitude !== undefined && typeof cafe.latitude !== 'number') {
    errors.push(`Cafe ${index + 1}: Invalid "latitude" field (must be number)`)
  }

  if (cafe.longitude !== undefined && typeof cafe.longitude !== 'number') {
    errors.push(`Cafe ${index + 1}: Invalid "longitude" field (must be number)`)
  }

  if (cafe.ambianceScore !== undefined && typeof cafe.ambianceScore !== 'number') {
    errors.push(`Cafe ${index + 1}: Invalid "ambianceScore" field (must be number)`)
  }

  if (cafe.chargeForAltMilk !== undefined && typeof cafe.chargeForAltMilk !== 'number') {
    errors.push(`Cafe ${index + 1}: Invalid "chargeForAltMilk" field (must be number)`)
  }

  // Drinks must be an array
  if (cafe.drinks && !Array.isArray(cafe.drinks)) {
    errors.push(`Cafe ${index + 1}: "drinks" must be an array`)
  }

  return errors
}

/**
 * Validate drinks array
 */
function validateDrinks(drinks: unknown[], cafeIndex: number): CsvDrink[] {
  return drinks.filter((drink, drinkIndex): drink is JsonRecord & { score: number } => {
    if (!isRecord(drink)) {
      console.warn(`Cafe ${cafeIndex + 1}, Drink ${drinkIndex + 1}: Invalid drink object - skipping`)
      return false
    }

    // Required: score
    if (typeof drink.score !== 'number') {
      console.warn(`Cafe ${cafeIndex + 1}, Drink ${drinkIndex + 1}: Missing or invalid "score" field - skipping`)
      return false
    }

    // Optional: name (defaults to "Iced Matcha Latte" if missing)
    if (drink.name && typeof drink.name !== 'string') {
      console.warn(`Cafe ${cafeIndex + 1}, Drink ${drinkIndex + 1}: Invalid "name" field`)
      return false
    }

    return true
  }).map(drink => {
    return {
      name: optionalString(drink.name) || 'Iced Matcha Latte',
      score: drink.score,
      priceAmount: nullableNumber(drink.priceAmount),
      priceCurrency: nullableString(drink.priceCurrency),
      gramsUsed: nullableNumber(drink.gramsUsed),
      isDefault: drink.isDefault === true,
      notes: nullableString(drink.notes),
    }
  })
}
