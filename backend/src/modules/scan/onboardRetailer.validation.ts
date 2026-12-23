import { z } from 'zod';

export const onboardRetailerSchema = z.object({
  storeName: z.string().trim().min(1, 'Store name is required').max(120),
  retailerName: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(32).optional(),
  email: z.string().trim().email().optional().or(z.literal('')),
  address: z.string().trim().max(500).optional(),
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
  pincode: z.string().trim().max(20).optional(),
  country: z.string().trim().max(80).optional(),
});

export type OnboardRetailerInput = z.infer<typeof onboardRetailerSchema>;
