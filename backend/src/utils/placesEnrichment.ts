import { Env } from '../types';

/**
 * Extract place ID from various Google Maps URL formats
 */
function extractPlaceIdFromUrl(url: string): string | null {
  try {
    // Format 1: /place/Name/@lat,lng with CID in URL path
    const cidMatch = url.match(/:0x([a-f0-9]+)/i);
    if (cidMatch) {
      // Try to find a ChIJ format ID in the URL first
      const chijMatch = url.match(/!1s(ChIJ[A-Za-z0-9_-]+)/);
      if (chijMatch) {
        return chijMatch[1];
      }
      // If no ChIJ format, return the hex CID
      return '0x' + cidMatch[1];
    }

    // Format 2: https://www.google.com/maps/place/.../@lat,lng,zoom/data=...!1sChIJ...
    const placeIdMatch = url.match(/!1s(ChIJ[A-Za-z0-9_-]+)/);
    if (placeIdMatch) {
      return placeIdMatch[1];
    }

    // Format 3: https://www.google.com/maps/place/?q=place_id:ChIJ...
    const directMatch = url.match(/place_id[=:](ChIJ[A-Za-z0-9_-]+)/);
    if (directMatch) {
      return directMatch[1];
    }

    return null;
  } catch {
    return null;
  }
}

const BASE_FIELDS = [
  'id',
  'displayName',
  'formattedAddress',
  'location',
  'currentOpeningHours',
  'internationalPhoneNumber',
  'websiteUri',
];

/** Fields the admin place lookup also needs (they bill at a higher Places SKU, so bulk import skips them) */
export const LOOKUP_EXTRA_FIELDS = ['rating', 'userRatingCount', 'googleMapsUri'];

/**
 * Raw place from the Google Places API (New).
 * https://developers.google.com/maps/documentation/places/web-service/reference/rest/v1/places
 */
export interface GooglePlace {
  displayName?: { text?: string };
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  currentOpeningHours?: { weekdayDescriptions?: string[] };
  internationalPhoneNumber?: string;
  websiteUri?: string;
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
}

function placesApiError(status: number, statusText: string): Error {
  if (status === 400) return new Error('Invalid Google Maps URL or place ID');
  if (status === 403) return new Error('Google API key is invalid or disabled');
  if (status === 404) return new Error('Place not found. Please verify the Google Maps URL.');
  if (status === 429) return new Error('Google API rate limit exceeded. Please try again later.');
  return new Error(`Google Places API error: ${status} ${statusText}`);
}

/**
 * Look up a place from a Google Maps URL.
 * Throws an Error with a user-facing message when the URL can't be resolved or the API fails.
 */
export async function fetchGooglePlace(
  googleMapsUrl: string,
  env: Env,
  extraFields: string[] = []
): Promise<GooglePlace> {
  const placeId = extractPlaceIdFromUrl(googleMapsUrl);
  if (!placeId) {
    throw new Error('Could not extract place ID from URL. Please use a full Google Maps URL (not shortened link).');
  }

  const fields = [...BASE_FIELDS, ...extraFields];

  // Hex CID format (0x...) has no usable place ID, so search for the place by name instead
  if (placeId.startsWith('0x')) {
    const nameMatch = googleMapsUrl.match(/\/place\/([^/@]+)/);
    const placeName = nameMatch ? decodeURIComponent(nameMatch[1].replace(/\+/g, ' ')) : '';
    if (!placeName) {
      throw new Error('Could not extract place name from URL');
    }

    const searchResponse = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': env.GOOGLE_PLACES_API_KEY || '',
        'X-Goog-FieldMask': fields.map((field) => `places.${field}`).join(','),
      },
      body: JSON.stringify({ textQuery: placeName, maxResultCount: 1 }),
    });

    if (!searchResponse.ok) {
      console.error('Google Places Text Search error:', {
        status: searchResponse.status,
        body: await searchResponse.text(),
        placeName,
      });
      throw placesApiError(searchResponse.status, searchResponse.statusText);
    }

    const searchData = (await searchResponse.json()) as { places?: GooglePlace[] };
    if (!searchData.places || searchData.places.length === 0) {
      throw new Error('Place not found');
    }
    return searchData.places[0];
  }

  // Place Details API for ChIJ format IDs
  const response = await fetch(`https://places.googleapis.com/v1/places/${placeId}`, {
    headers: {
      'X-Goog-Api-Key': env.GOOGLE_PLACES_API_KEY || '',
      'X-Goog-FieldMask': fields.join(','),
    },
  });

  if (!response.ok) {
    console.error('Google Places API error:', {
      status: response.status,
      body: await response.text(),
      placeId,
    });
    throw placesApiError(response.status, response.statusText);
  }

  return (await response.json()) as GooglePlace;
}

/**
 * Enrich cafe data by looking up Google Places information.
 * Returns null (and logs) when the place can't be found, so bulk import can fall back to CSV data.
 */
export async function enrichCafeFromGoogleMaps(googleMapsUrl: string, env: Env) {
  try {
    const place = await fetchGooglePlace(googleMapsUrl, env);
    return {
      address: place.formattedAddress || '',
      latitude: place.location?.latitude || 0,
      longitude: place.location?.longitude || 0,
      hours: place.currentOpeningHours?.weekdayDescriptions
        ? JSON.stringify(place.currentOpeningHours.weekdayDescriptions)
        : undefined,
    };
  } catch (error) {
    console.warn('Could not enrich cafe from Google Maps:', googleMapsUrl, error);
    return null;
  }
}
