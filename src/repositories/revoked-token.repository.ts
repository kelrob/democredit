import type Redis from 'ioredis';

const REVOKED_TOKEN_PREFIX = 'revoked:jti:';

export class RevokedTokenRepository {
  constructor(private readonly redis: Redis) {}

  async revoke(jti: string, expiresAt: Date): Promise<void> {
    const ttlSeconds = Math.ceil((expiresAt.getTime() - Date.now()) / 1000);
    if (ttlSeconds <= 0) return;
    await this.redis.set(`${REVOKED_TOKEN_PREFIX}${jti}`, '1', 'EX', ttlSeconds);
  }

  async isRevoked(jti: string): Promise<boolean> {
    const value = await this.redis.get(`${REVOKED_TOKEN_PREFIX}${jti}`);
    return value !== null;
  }
}
