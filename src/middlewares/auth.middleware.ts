import type { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '@/utils/token';
import { UnauthorizedError } from '@/utils/errors';
import type { RevokedTokenRepository } from '@/repositories/revoked-token.repository';

export const createAuthMiddleware = (revokedTokenRepo: RevokedTokenRepository) =>
  async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return next(new UnauthorizedError('Missing or malformed authorization header'));
    }

    const token = authHeader.slice(7);
    try {
      const payload = verifyAccessToken(token);

      if (await revokedTokenRepo.isRevoked(payload.jti)) {
        return next(new UnauthorizedError('Token has been revoked'));
      }

      req.user = { id: payload.sub, email: payload.email, jti: payload.jti };
      next();
    } catch {
      next(new UnauthorizedError('Invalid or expired access token'));
    }
  };
