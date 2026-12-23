import { z } from 'zod';

export const guestOutreachCardSchema = z.object({
  storeName: z.string().trim().min(1, 'Store name is required').max(191),
  retailerName: z.string().trim().max(191).optional(),
  phone: z.string().trim().max(32).optional(),
  address: z.string().trim().max(1000).optional(),
});

export type GuestOutreachCardInput = z.infer<typeof guestOutreachCardSchema>;
