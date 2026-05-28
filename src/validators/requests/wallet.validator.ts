import { z } from '@/lib/zod';

const positiveAmount = z.coerce.number().positive('Amount must be greater than zero').multipleOf(0.01, 'Amount cannot have more than 2 decimal places');

export const FundWalletSchema = z.object({
  amount: positiveAmount,
});

export const TransferSchema = z.object({
  recipient_email: z.email('Invalid recipient email'),
  amount: positiveAmount,
  description: z.string().max(255).trim().optional(),
});

export const WithdrawSchema = z.object({
  amount: positiveAmount,
  description: z.string().max(255).trim().optional(),
});

export type FundWalletDto = z.infer<typeof FundWalletSchema>;
export type TransferDto = z.infer<typeof TransferSchema>;
export type WithdrawDto = z.infer<typeof WithdrawSchema>;
