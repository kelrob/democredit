import { z } from '@/lib/zod';

export const UserSchema = z.object({
  id: z.string(),
  first_name: z.string(),
  last_name: z.string(),
  email: z.string(),
  phone: z.string(),
  password_hash: z.string(),
  created_at: z.date(),
  updated_at: z.date(),
});

export const SafeUserSchema = UserSchema.omit({ password_hash: true });

export type User = z.infer<typeof UserSchema>;
export type SafeUser = z.infer<typeof SafeUserSchema>;
