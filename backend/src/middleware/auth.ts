import { USER_ROLES, USER_STATUSES, type UserProfile } from '@expensemanager/shared';
import type { NextFunction, Request, Response } from 'express';
import { getDataStore } from '../services/dataStore.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export interface DecodedAuthToken {
  uid: string;
  email: string;
  name?: string;
}

export type TokenVerifier = (token: string) => Promise<DecodedAuthToken>;

let tokenVerifier: TokenVerifier | null = null;

/**
 * Registers the active token verifier.
 * Phase 7 wires Firebase Admin SDK verifyIdToken here; Phase 5 tests inject a test verifier.
 */
export function setTokenVerifier(verifier: TokenVerifier | null) {
  tokenVerifier = verifier;
}

declare global {
  namespace Express {
    interface Request {
      authToken?: DecodedAuthToken;
      user?: UserProfile;
    }
  }
}

function extractBearerToken(req: Request): string {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw new AppError(401, 'UNAUTHORIZED', 'Missing or invalid Authorization header');
  }
  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    throw new AppError(401, 'UNAUTHORIZED', 'Empty bearer token');
  }
  return token;
}

export const authenticateTokenOnly = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const token = extractBearerToken(req);
    if (!tokenVerifier) {
      throw new AppError(
        503,
        'AUTH_NOT_CONFIGURED',
        'Authentication verifier is not configured yet'
      );
    }
    try {
      req.authToken = await tokenVerifier(token);
      next();
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError(401, 'INVALID_TOKEN', 'Invalid or expired authentication token');
    }
  }
);

export const authenticate = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const token = extractBearerToken(req);
    if (!tokenVerifier) {
      throw new AppError(
        503,
        'AUTH_NOT_CONFIGURED',
        'Authentication verifier is not configured yet'
      );
    }

    let decoded: DecodedAuthToken;
    try {
      decoded = await tokenVerifier(token);
    } catch {
      throw new AppError(401, 'INVALID_TOKEN', 'Invalid or expired authentication token');
    }

    const store = getDataStore();
    const user = await store.findUserByFirebaseUid(decoded.uid);
    if (!user) {
      throw new AppError(
        401,
        'USER_NOT_INITIALIZED',
        'User profile not initialized. Complete registration first.'
      );
    }

    if (user.status !== USER_STATUSES.ACTIVE) {
      throw new AppError(
        403,
        'ACCOUNT_RESTRICTED',
        `Account is ${user.status.toLowerCase()}. Contact support.`
      );
    }

    req.authToken = decoded;
    req.user = user;
    next();
  }
);

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
  }
  if (req.user.role !== USER_ROLES.ADMIN) {
    return next(
      new AppError(403, 'FORBIDDEN', 'Administrator privileges required')
    );
  }
  return next();
}
