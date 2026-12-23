import { z } from 'zod';
import { isValidPhoneDigits, normalizePhoneDigits, PHONE_DIGIT_LENGTH } from '../../utils/phone.js';
import { structuredAddressSchema } from '../profile/address.validation.js';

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

const phoneAvailabilityField = z
  .string()
  .transform((value) => normalizePhoneDigits(value) ?? value)
  .refine(isValidPhoneDigits, `Phone number must be exactly ${PHONE_DIGIT_LENGTH} digits`);

const usernameField = z
  .string()
  .min(3, 'Username must be at least 3 characters')
  .max(50, 'Username is too long')
  .regex(/^[a-z0-9._-]+$/, 'Only lowercase letters, numbers, ., _, - are allowed')
  .transform((value) => value.trim().toLowerCase());

const storeNameField = z
  .string()
  .min(2, 'Store name must be at least 2 characters')
  .max(30, 'Store name must be at most 30 characters');

const retailerNameField = z
  .string()
  .min(2, 'Retailer name must be at least 2 characters')
  .max(60, 'Retailer name must be at most 60 characters');

export const createRetailerSchema = z.object({
  storeName: storeNameField,
  retailerName: retailerNameField.optional(),
  username: usernameField,
  password: z.string().min(6, 'Password must be at least 6 characters'),
  email: z.union([z.string().email(), z.literal('')]).optional(),
  phone: optionalPhoneField,
}).merge(structuredAddressSchema.partial());

export const updateRetailerSchema = z.object({
  storeName: storeNameField.optional(),
  retailerName: retailerNameField.optional(),
  email: z.union([z.string().email(), z.literal('')]).optional(),
  phone: optionalPhoneField,
  status: z.enum(['ACTIVE', 'HOLD', 'INACTIVE']).optional(),
}).merge(structuredAddressSchema.partial());

export const createRetailerGroupSchema = z.object({
  name: z.string().min(1, 'Group name is required'),
  color: z.string().optional(),
  retailerIds: z.array(z.string()).optional(),
});

export const updateRetailerGroupSchema = z.object({
  name: z.string().min(1).optional(),
  color: z.string().optional(),
  retailerIds: z.array(z.string()).optional(),
});

export const assignRetailerGroupsSchema = z.object({
  groupIds: z.array(z.string()).default([]),
});

export const retailerUsernameAvailabilitySchema = z.object({
  username: usernameField,
});

export const retailerEmailAvailabilitySchema = z.object({
  email: z.string().email(),
  excludeUserId: z.string().uuid().optional(),
});

export const retailerPhoneAvailabilitySchema = z.object({
  phone: phoneAvailabilityField,
  excludeRetailerId: z.string().uuid().optional(),
});

export const retailerListQuerySchema = z.object({
  all: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => value === 'true'),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  search: z.string().optional(),
  status: z.enum(['ALL', 'ACTIVE', 'INACTIVE']).optional().default('ALL'),
  groupIds: z
    .string()
    .optional()
    .transform((value) =>
      value
        ? value
            .split(',')
            .map((id) => id.trim())
            .filter(Boolean)
        : [],
    ),
});
