import { z } from 'zod';
import { isValidPhoneDigits, normalizePhoneDigits, PHONE_DIGIT_LENGTH } from '../../utils/phone.js';
import { structuredAddressSchema } from './address.validation.js';

const optionalPhoneField = z
  .string()
  .optional()
  .transform((value) => {
    const trimmed = value?.trim();
    if (!trimmed) return undefined;
    return normalizePhoneDigits(trimmed) ?? trimmed;
  })
  .refine(
    (value) => value === undefined || isValidPhoneDigits(value),
    `Phone number must be exactly ${PHONE_DIGIT_LENGTH} digits`,
  );

export const updateProfileSchema = z.object({
  companyName: z.string().min(1).optional(),
  storeName: z
    .string()
    .min(2, 'Store name must be at least 2 characters')
    .max(30, 'Store name must be at most 30 characters')
    .optional(),
  retailerName: z
    .union([
      z.string().min(2, 'Retailer name must be at least 2 characters').max(60, 'Retailer name must be at most 60 characters'),
      z.literal(''),
    ])
    .optional(),
  email: z.string().email('Valid email is required').optional(),
  phone: optionalPhoneField,
  logo: z.string().optional(),
}).merge(structuredAddressSchema.partial());

export const analyticsQuerySchema = z.object({
  range: z.enum(['7', '30', '90', 'custom']).default('30'),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});
