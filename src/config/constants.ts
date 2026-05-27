export const AUTH = {
  ACCESS_TOKEN_TTL: '15m',
  ACCESS_TOKEN_TTL_MS: 15 * 60 * 1000,        // 15 minutes
  REFRESH_TOKEN_TTL_MS: 7 * 24 * 60 * 60 * 1000, // 7 days
  BCRYPT_ROUNDS: 12,
} as const;
