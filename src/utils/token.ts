import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { ulid } from 'ulid';
import { env } from '@/config/env';
import { AUTH } from '@/config/constants';
import type { JwtPayload, TokenPair } from '@/types/common.types';

export const signAccessToken = (payload: Omit<JwtPayload, 'jti'>): string => {
  return jwt.sign({ ...payload, jti: ulid() }, env.JWT_SECRET, {
    expiresIn: AUTH.ACCESS_TOKEN_TTL,
  });
};

export const verifyAccessToken = (token: string): JwtPayload => {
  return jwt.verify(token, env.JWT_SECRET) as JwtPayload;
};

export const generateRefreshToken = (): { raw: string; hash: string; expiresAt: Date } => {
  const raw = crypto.randomBytes(64).toString('hex');
  const hash = crypto.createHash('sha256').update(raw).digest('hex');
  const expiresAt = new Date(Date.now() + AUTH.REFRESH_TOKEN_TTL_MS);
  return { raw, hash, expiresAt };
};

export const hashRefreshToken = (raw: string): string =>
  crypto.createHash('sha256').update(raw).digest('hex');

export const buildTokenPair = (userId: string, email: string): TokenPair & { refreshRaw: string; refreshHash: string; refreshExpiresAt: Date } => {
  const access_token = signAccessToken({ sub: userId, email });
  const { raw, hash, expiresAt } = generateRefreshToken();
  return {
    access_token,
    refresh_token: raw,
    refreshRaw: raw,
    refreshHash: hash,
    refreshExpiresAt: expiresAt,
  };
};
