import type { Knex } from 'knex';
import { ulid } from 'ulid';
import type { Transaction, TransactionType } from '@/validators/schemas/wallet.schema';

export interface CreateTransactionInput {
  wallet_id: string;
  type: TransactionType;
  amount: number;
  balance_before: number;
  balance_after: number;
  description: string;
  metadata?: Record<string, unknown>;
}

export class TransactionRepository {
  constructor(private readonly db: Knex) {}

  async create(input: CreateTransactionInput, trx?: Knex.Transaction): Promise<Transaction> {
    const now = new Date();
    const transaction: Transaction = {
      id: ulid(),
      reference: ulid(),
      wallet_id: input.wallet_id,
      type: input.type,
      amount: input.amount,
      balance_before: input.balance_before,
      balance_after: input.balance_after,
      description: input.description,
      status: 'completed',
      metadata: input.metadata ?? null,
      created_at: now,
      updated_at: now,
    };

    await (trx ?? this.db)<Transaction>('transactions').insert(transaction);
    return transaction;
  }

  async findByWalletId(walletId: string, limit = 20, offset = 0): Promise<Transaction[]> {
    return this.db<Transaction>('transactions')
      .where({ wallet_id: walletId })
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);
  }

  async countByWalletId(walletId: string): Promise<number> {
    const result = await this.db('transactions')
      .where({ wallet_id: walletId })
      .count<[{ count: string }]>('id as count')
      .first();
    return result ? parseInt(result.count, 10) : 0;
  }
}
