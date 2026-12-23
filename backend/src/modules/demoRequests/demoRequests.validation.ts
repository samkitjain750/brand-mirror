import { z } from 'zod';

const businessTypes = z.enum([
  'Manufacturer',
  'Brand',
  'Distributor',
  'Retailer',
  'Marketing Agency',
]);

const industries = z.enum(['Jewellery', 'Fashion', 'Electronics', 'Furniture', 'FMCG', 'Other']);

const retailerCounts = z.enum(['1-25', '25-100', '100-500', '500-1000', '1000+']);

const demoStatuses = z.enum(['new', 'contacted', 'demo_scheduled', 'converted', 'closed']);

const phoneSchema = z
  .string()
  .min(1)
  .max(32)
  .refine((val) => {
    const digits = val.replace(/\D/g, '');
    return digits.length >= 10 && digits.length <= 15;
  }, 'Enter a valid phone number');

export const createDemoRequestSchema = z.object({
  companyName: z.string().trim().min(1).max(191),
  contactPerson: z.string().trim().min(1).max(191),
  email: z.string().trim().email().max(191),
  phone: phoneSchema,
  businessType: businessTypes,
  industry: industries.optional().nullable().or(z.literal('')).transform((v) => v || null),
  retailerCount: retailerCounts.optional().nullable().or(z.literal('')).transform((v) => v || null),
  state: z.string().trim().min(1).max(100),
  city: z.string().trim().min(1).max(100),
  message: z.string().trim().max(5000).optional().nullable(),
});

export const updateDemoRequestSchema = z.object({
  status: demoStatuses.optional(),
  notes: z.string().max(10000).optional().nullable(),
  assignedTo: z.string().max(191).optional().nullable(),
  demoScheduledAt: z.union([z.string().datetime(), z.string().min(1)]).optional().nullable(),
});

export type CreateDemoRequestBody = z.infer<typeof createDemoRequestSchema>;
export type UpdateDemoRequestBody = z.infer<typeof updateDemoRequestSchema>;
