export type LeadTier = 'hot' | 'warm' | 'cold';

export type LeadScoringInput = {
  businessType?: string | null;
  retailerNetworkSize?: string | null;
  marketingCreativesFrequency?: string | null;
  multiCityDealers?: string | null;
  wantsDemo?: string | null;
  immediateRequirement?: string | null;
  sendsFestivalCreatives?: string | null;
  wantsPersonalizedCreatives?: string | null;
};

/** Point weights — maximum achievable score is 100. */
export function scoreExhibitionLead(input: LeadScoringInput): { score: number; tier: LeadTier } {
  let score = 0;

  if (input.businessType === 'Manufacturer') score += 15;

  switch (input.retailerNetworkSize) {
    case '25–100':
      score += 8;
      break;
    case '100–500':
      score += 15;
      break;
    case '500–1000':
    case '1000+':
      score += 23;
      break;
    default:
      break;
  }

  if (input.marketingCreativesFrequency === 'Regularly') score += 12;
  else if (input.marketingCreativesFrequency === 'Occasionally') score += 6;

  if (input.multiCityDealers === 'Yes') score += 7;
  if (input.wantsDemo === 'Yes') score += 15;
  if (input.immediateRequirement === 'Yes') score += 15;
  if (input.sendsFestivalCreatives === 'Yes') score += 8;
  if (input.wantsPersonalizedCreatives === 'Yes') score += 5;

  score = Math.min(100, score);

  const tier: LeadTier = score > 70 ? 'hot' : score >= 40 ? 'warm' : 'cold';
  return { score, tier };
}
