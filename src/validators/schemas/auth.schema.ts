import { z } from '@/lib/zod';

export const RefreshTokenRecordSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  token_hash: z.string(),
  expires_at: z.date(),
  revoked_at: z.date().nullable(),
  created_at: z.date(),
});

export type RefreshToken = z.infer<typeof RefreshTokenRecordSchema>;
