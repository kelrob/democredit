import type { Knex } from 'knex';
import { ulid } from 'ulid';
import type { Wallet } from '@/validators/schemas/wallet.schema';

export class WalletRepository {
  constructor(private readonly db: Knex) {}

  private conn(trx?: Knex.Transaction) {
    return (trx ?? this.db)<Wallet>('wallets');
  }

  async findByUserId(userId: string, trx?: Knex.Transaction): Promise<Wallet | undefined> {
    return this.conn(trx).where({ user_id: userId }).first();
  }

  async findByUserIdForUpdate(userId: string, trx: Knex.Transaction): Promise<Wallet | undefined> {
    return trx<Wallet>('wallets').where({ user_id: userId }).forUpdate().first();
  }

  async create(userId: string, trx?: Knex.Transaction): Promise<Wallet> {
    const now = new Date();
    const wallet: Wallet = {
      id: ulid(),
      user_id: userId,
      balance: 0,
      is_active: true,
      created_at: now,
      updated_at: now,
    };
    await this.conn(trx).insert(wallet);
    return wallet;
  }

  async updateBalance(id: string, balance: number, trx: Knex.Transaction): Promise<void> {
    await trx<Wallet>('wallets').where({ id }).update({ balance, updated_at: new Date() });
  }
}
