import { z } from 'zod';

const yesNo = z.enum(['Yes', 'No']);
const yesNoMaybe = z.enum(['Yes', 'No', 'Maybe']);

export const createExhibitionLeadSchema = z.object({
  firstName: z.string().max(191).optional().nullable(),
  lastName: z.string().max(191).optional().nullable(),
  designation: z.string().max(191).optional().nullable(),
  companyName: z.string().min(1).max(191),
  mobileNumber: z.string().max(32).optional().nullable(),
  whatsappNumber: z.string().max(32).optional().nullable(),
  email: z.union([z.literal(''), z.string().email()]).optional().nullable(),
  website: z.string().max(512).optional().nullable(),
  instagramHandle: z.string().max(191).optional().nullable(),
  address: z.string().max(2000).optional().nullable(),
  city: z.string().max(100).optional().nullable(),
  state: z.string().max(100).optional().nullable(),
  country: z.string().max(100).optional().nullable(),
  businessType: z.string().max(64).optional().nullable(),
  productCategory: z.string().max(255).optional().nullable(),
  retailerNetworkSize: z.string().max(32).optional().nullable(),
  multiCityDealers: yesNo.optional().nullable(),
  statesServed: z.string().max(191).optional().nullable(),
  marketingCreativesFrequency: z.string().max(32).optional().nullable(),
  wantsPersonalizedCreatives: yesNoMaybe.optional().nullable(),
  sendsFestivalCreatives: yesNo.optional().nullable(),
  hasMarketingTeam: yesNo.optional().nullable(),
  marketingTeamSize: z.string().max(32).optional().nullable(),
  wantsDemo: yesNo.optional().nullable(),
  immediateRequirement: yesNo.optional().nullable(),
  rawOcrText: z.string().max(10000).optional().nullable(),
});

export type CreateExhibitionLeadBody = z.infer<typeof createExhibitionLeadSchema>;
