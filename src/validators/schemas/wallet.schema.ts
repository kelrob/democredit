import { z } from '@/lib/zod';

export const WalletSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  balance: z.number(),
  is_active: z.boolean(),
  created_at: z.date(),
  updated_at: z.date(),
});

export const TransactionTypeSchema = z.enum(['credit', 'debit']);
export const TransactionStatusSchema = z.enum(['pending', 'completed', 'failed']);

export const TransactionSchema = z.object({
  id: z.string(),
  reference: z.string(),
  wallet_id: z.string(),
  type: TransactionTypeSchema,
  amount: z.number(),
  balance_before: z.number(),
  balance_after: z.number(),
  description: z.string(),
  status: TransactionStatusSchema,
  metadata: z.record(z.string(), z.unknown()).nullable(),
  created_at: z.date(),
  updated_at: z.date(),
});

export type Wallet = z.infer<typeof WalletSchema>;
export type Transaction = z.infer<typeof TransactionSchema>;
export type TransactionType = z.infer<typeof TransactionTypeSchema>;
export type TransactionStatus = z.infer<typeof TransactionStatusSchema>;
