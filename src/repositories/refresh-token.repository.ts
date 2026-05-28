import type { Knex } from 'knex';
import { ulid } from 'ulid';
import type { RefreshToken } from '@/validators/schemas/auth.schema';

export class RefreshTokenRepository {
  constructor(private readonly db: Knex) {}

  private conn(trx?: Knex.Transaction) {
    return (trx ?? this.db)<RefreshToken>('refresh_tokens');
  }

  async create(userId: string, tokenHash: string, expiresAt: Date, trx?: Knex.Transaction): Promise<void> {
    await this.conn(trx).insert({
      id: ulid(),
      user_id: userId,
      token_hash: tokenHash,
      expires_at: expiresAt,
      revoked_at: null,
      created_at: new Date(),
    });
  }

  async findActiveByHash(tokenHash: string): Promise<RefreshToken | undefined> {
    return this.conn()
      .where({ token_hash: tokenHash })
      .whereNull('revoked_at')
      .where('expires_at', '>', new Date())
      .first();
  }

  async revoke(id: string, trx?: Knex.Transaction): Promise<void> {
    await this.conn(trx).where({ id }).update({ revoked_at: new Date() });
  }

  async revokeByUserAndHash(userId: string, tokenHash: string): Promise<void> {
    await this.conn().where({ user_id: userId, token_hash: tokenHash }).whereNull('revoked_at').update({ revoked_at: new Date() });
  }
}
