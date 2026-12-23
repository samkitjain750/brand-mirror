import type { ExhibitionLeadForm, LeadTier, QualificationData } from './types';

export type LeadGrade = 'A+' | 'A' | 'B' | 'C';

/** Point weights — maximum achievable score is 100. */
export function scoreExhibitionLead(input: QualificationData): { score: number; tier: LeadTier } {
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

export function gradeFromScore(score: number): LeadGrade {
  if (score >= 85) return 'A+';
  if (score >= 70) return 'A';
  if (score >= 40) return 'B';
  return 'C';
}

export function networkReachLabel(size: string): string {
  switch (size) {
    case '1000+':
      return '1000+ Stores';
    case '500–1000':
      return '500–1000 Stores';
    case '100–500':
      return '100–500 Stores';
    case '25–100':
      return '25–100 Stores';
    case 'Less than 25':
      return 'Under 25 Stores';
    default:
      return '—';
  }
}

export function estimateAnnualReach(size: string): string {
  switch (size) {
    case '1000+':
      return '50,000+';
    case '500–1000':
      return '25,000+';
    case '100–500':
      return '10,000+';
    case '25–100':
      return '2,500+';
    case 'Less than 25':
      return '500+';
    default:
      return '—';
  }
}

export function getRecommendedAction(data: QualificationData, score: number): string {
  if (data.wantsDemo === 'Yes' || score >= 85) return 'Schedule Demo Immediately';
  if (data.immediateRequirement === 'Yes') return 'Priority Follow-up Today';
  if (score >= 70) return 'Book Demo This Week';
  if (score >= 40) return 'Nurture with Case Studies';
  return 'Add to Long-term Pipeline';
}

export function getQuickInsights(data: QualificationData): string[] {
  const insights: string[] = [];

  if (data.retailerNetworkSize) {
    insights.push(networkReachLabel(data.retailerNetworkSize));
  }

  if (data.multiCityDealers === 'Yes') insights.push('Multi-state Network');
  if (data.statesServed) insights.push(data.statesServed);
  if (data.wantsDemo === 'Yes') insights.push('Interested in Demo');
  if (data.immediateRequirement === 'Yes') insights.push('Immediate Requirement');
  if (data.sendsFestivalCreatives === 'Yes') insights.push('Active Campaign Sender');
  if (data.wantsPersonalizedCreatives === 'Yes') insights.push('Wants Personalization');

  return insights.slice(0, 4);
}

export function contactDisplayName(form: Pick<ExhibitionLeadForm, 'firstName' | 'lastName' | 'retailerName'>) {
  const full = `${form.firstName} ${form.lastName}`.trim();
  return full || form.retailerName.trim() || 'Contact';
}

export function contactInitials(form: Pick<ExhibitionLeadForm, 'firstName' | 'lastName' | 'retailerName' | 'storeName'>) {
  const name = contactDisplayName(form);
  if (name && name !== 'Contact') {
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('');
  }
  return form.storeName.slice(0, 2).toUpperCase() || '?';
}
