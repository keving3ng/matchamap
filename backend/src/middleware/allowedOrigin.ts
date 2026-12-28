import { IRequest } from 'itty-router';
import { Env } from '../types';
import { errorResponse } from '../utils/response';
import { isAllowedOrigin } from '../utils/cors';
import { HTTP_STATUS } from '../constants';

const READ_ONLY_METHODS = ['GET', 'HEAD', 'OPTIONS'];

export function requireAllowedOrigin() {
  return async (request: IRequest, env: Env): Promise<Response | void> => {
    const origin = request.headers.get('Origin');
    if (READ_ONLY_METHODS.includes(request.method) || origin === null) {
      return undefined;
    }
    if (isAllowedOrigin(origin, env)) {
      return undefined;
    }
    return errorResponse('Origin not allowed', HTTP_STATUS.FORBIDDEN, request as Request, env);
  };
}
