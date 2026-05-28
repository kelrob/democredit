import { z } from "@/lib/zod";

export const RegisterSchema = z.object({
  first_name: z.string().min(2).max(100).trim().openapi({ description: 'First name', example: 'John' }),
  last_name: z.string().min(2).max(100).trim().openapi({ description: 'Last name', example: 'Doe' }),
  email: z.email().toLowerCase().trim().openapi({ description: 'Email address', example: 'john@example.com' }),
  phone: z
    .string()
    .regex(
      /^(\+[1-9]\d{10,14}|0[789]\d{9})$/,
      "Phone must be a valid Nigerian number (e.g. 08012345678) or international format (e.g. +2348012345678)",
    )
    .trim()
    .openapi({ description: 'Nigerian local (08012345678) or international (+2348012345678)', example: '08012345678' }),
  password: z
    .string()
    .min(8)
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/,
      "Password must contain uppercase, lowercase, number and special character",
    )
    .openapi({ description: 'Min 8 chars — must include uppercase, lowercase, number and special character (@$!%*?&)', example: 'Secret@123' }),
});

export const LoginSchema = z.object({
  email: z.email().toLowerCase().trim().openapi({ example: 'john@example.com' }),
  password: z.string().min(1).openapi({ example: 'Secret@123' }),
});

export const RefreshTokenSchema = z.object({
  refresh_token: z.string().min(1).openapi({ description: 'Refresh token received at login or last refresh' }),
});

export type RegisterDto = z.infer<typeof RegisterSchema>;
export type LoginDto = z.infer<typeof LoginSchema>;
export type RefreshTokenDto = z.infer<typeof RefreshTokenSchema>;
