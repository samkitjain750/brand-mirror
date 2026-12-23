import { z } from 'zod';

export const emailBodySchema = z.object({
  email: z.string().email('Valid email is required').transform((v) => v.trim().toLowerCase()),
});

export const verifyEmailCodeSchema = z.object({
  code: z
    .string()
    .length(6, 'Verification code must be 6 digits')
    .regex(/^\d{6}$/, 'Verification code must be 6 digits'),
});

export const forgotPasswordRequestSchema = z.object({
  email: z.string().email('Valid email is required').transform((v) => v.trim().toLowerCase()),
});

export const forgotPasswordResetSchema = z.object({
  email: z.string().email('Valid email is required').transform((v) => v.trim().toLowerCase()),
  code: z
    .string()
    .length(6, 'Reset code must be 6 digits')
    .regex(/^\d{6}$/, 'Reset code must be 6 digits'),
  password: z.string().min(1),
  confirmPassword: z.string().min(1),
});
