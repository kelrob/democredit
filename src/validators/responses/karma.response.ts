import { z } from '@/lib/zod';

const KarmaDataSchema = z.object({
  karma_identity: z.string(),
  amount_in_contention: z.string().nullable(),
  reason: z.string().nullable(),
  default_date: z.string().nullable(),
  karma_type: z.object({ karma: z.string() }).nullable(),
  karma_identity_type: z.object({ identity_type: z.string() }).nullable(),
  reporting_entity: z.object({ name: z.string(), email: z.string() }).nullable(),
});

export const KarmaResponseSchema = z.object({
  status: z.string(),
  message: z.string(),
  data: KarmaDataSchema.nullable(),
});

export type KarmaResponse = z.infer<typeof KarmaResponseSchema>;
