import { z } from 'zod';

const optionalAddressPart = (max: number) =>
  z
    .string()
    .max(max)
    .optional()
    .transform((value) => {
      const trimmed = value?.trim();
      return trimmed ? trimmed : undefined;
    });

export const structuredAddressSchema = z.object({
  addressLine1: optionalAddressPart(120),
  city: optionalAddressPart(60),
  state: optionalAddressPart(60),
  pincode: optionalAddressPart(10),
  /** Legacy API field — mapped to addressLine1 when structured fields are omitted */
  address: optionalAddressPart(500),
});

export type StructuredAddressInput = z.infer<typeof structuredAddressSchema>;
