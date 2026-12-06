import { IRequest } from 'itty-router';
import { Env } from '../types';
import { errorResponse } from '../utils/response';
import { HTTP_STATUS } from '../constants';

/**
 * HTTPS enforcement middleware
 *
 * Ensures all requests in production are made over HTTPS.
 * Cloudflare Workers run at the edge and handle TLS termination,
 * so we check the X-Forwarded-Proto header.
 */

export function requireHTTPS() {
  return async (request: IRequest, env: Env): Promise<Response | void> => {
    // Only enforce HTTPS in production
    if (env.ENVIRONMENT !== 'production') {
      return undefined; // Allow in development
    }

    const url = new URL(request.url);
    const proto = request.headers.get('X-Forwarded-Proto') || url.protocol.replace(':', '');

    // Check if request is over HTTPS
    if (proto !== 'https') {
      return errorResponse(
        'HTTPS required. Please use https:// instead of http://',
        HTTP_STATUS.FORBIDDEN,
        request as Request,
        env
      );
    }

    return undefined; // Allow request
  };
}
