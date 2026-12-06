import { IRequest } from 'itty-router';
import { Env } from '../types';
import { verifyToken, JWTPayload } from '../utils/auth';
import { errorResponse } from '../utils/response';
import { HTTP_STATUS } from '../constants';

/**
 * Extended request with authenticated user
 */
export interface AuthenticatedRequest extends IRequest {
  user?: JWTPayload;
}

/**
 * Middleware to require authentication
 * Reads the JWT from the httpOnly access_token cookie and verifies it
 */
export function requireAuth() {
  return async (request: AuthenticatedRequest, env: Env): Promise<Response | void> => {
    const cookies = (request.headers.get('Cookie') || '').split(';').map(c => c.trim());
    const token = cookies.find(c => c.startsWith('access_token='))?.slice('access_token='.length);

    if (!token) {
      return errorResponse('Unauthorized: Missing access token cookie', HTTP_STATUS.UNAUTHORIZED, request as Request, env);
    }

    if (!env.JWT_SECRET) {
      console.error('[AUTH] JWT_SECRET is not configured');
      return errorResponse('Server configuration error', HTTP_STATUS.INTERNAL_SERVER_ERROR, request as Request, env);
    }

    const payload = await verifyToken(token, env.JWT_SECRET);
    if (!payload) {
      return errorResponse('Unauthorized: Invalid or expired token', HTTP_STATUS.UNAUTHORIZED, request as Request, env);
    }

    request.user = payload;
    return undefined;
  };
}

/**
 * Middleware to require admin role
 * Must be used after requireAuth()
 */
function requireAdmin() {
  return async (request: AuthenticatedRequest, env: Env): Promise<Response | void> => {
    if (!request.user) {
      return errorResponse('Unauthorized: Authentication required', HTTP_STATUS.UNAUTHORIZED, request as Request, env);
    }

    if (request.user.role !== 'admin') {
      return errorResponse('Forbidden: Admin access required', HTTP_STATUS.FORBIDDEN, request as Request, env);
    }

    // Continue to next handler
    return undefined;
  };
}

/**
 * Combined middleware: require auth + admin
 */
export function requireAdminAuth() {
  return async (request: AuthenticatedRequest, env: Env): Promise<Response | void> => {
    // First check auth
    const authResult = await requireAuth()(request, env);
    if (authResult) return authResult;

    // Then check admin
    const adminResult = await requireAdmin()(request, env);
    if (adminResult) return adminResult;

    return undefined;
  };
}
