import { IRequest } from 'itty-router';
import { Env } from '../types';
import { jsonResponse, errorResponse, badRequestResponse } from '../utils/response';
import { HTTP_STATUS, CACHE_CONSTANTS } from '../constants';
import { safeValidate, lookupPlaceRequestSchema } from '../validators';
import { fetchGooglePlace, LOOKUP_EXTRA_FIELDS } from '../utils/placesEnrichment';

/**
 * POST /api/admin/places/lookup
 * Look up a place from Google Maps URL and return structured data
 */
export async function lookupPlace(request: IRequest, env: Env): Promise<Response> {
  try {
    const body = await request.json();

    // Validate input using Zod schema
    const validation = safeValidate(lookupPlaceRequestSchema, body);
    if (!validation.success) {
      return badRequestResponse(validation.error, request as Request, env);
    }

    const { googleMapsUrl } = validation.data;

    const data = await fetchGooglePlace(googleMapsUrl, env, LOOKUP_EXTRA_FIELDS);

    // Transform to our format
    const placeData = {
      name: data.displayName?.text || '',
      address: data.formattedAddress || '',
      latitude: data.location?.latitude || 0,
      longitude: data.location?.longitude || 0,
      hours: data.currentOpeningHours?.weekdayDescriptions
        ? JSON.stringify(data.currentOpeningHours.weekdayDescriptions)
        : '',
      phone: data.internationalPhoneNumber || '',
      website: data.websiteUri || '',
      googleMapsUrl: data.googleMapsUri || googleMapsUrl,
      rating: data.rating || 0,
      reviewCount: data.userRatingCount || 0,
    };

    return jsonResponse(
      { place: placeData },
      HTTP_STATUS.OK,
      request as Request,
      env,
      CACHE_CONSTANTS.NO_STORE
    );
  } catch (error) {
    console.error('Error looking up place:', error);
    
    // Return specific error message if available, otherwise generic message
    const errorMessage = error instanceof Error ? error.message : 'Failed to lookup place from Google Maps';

    // Determine appropriate HTTP status code
    let statusCode: number = HTTP_STATUS.INTERNAL_SERVER_ERROR;
    if (error instanceof Error) {
      if (error.message.startsWith('Could not extract place ID')) {
        statusCode = HTTP_STATUS.BAD_REQUEST;
      } else if (error.message.includes('not found') || error.message.includes('Invalid Google Maps URL')) {
        statusCode = HTTP_STATUS.NOT_FOUND;
      } else if (error.message.includes('rate limit')) {
        statusCode = HTTP_STATUS.TOO_MANY_REQUESTS;
      } else if (error.message.includes('API key is invalid')) {
        statusCode = HTTP_STATUS.FORBIDDEN;
      }
    }
    
    return errorResponse(
      errorMessage,
      statusCode,
      request as Request,
      env
    );
  }
}
