export type YesNo = 'Yes' | 'No';
export type YesNoMaybe = 'Yes' | 'No' | 'Maybe';
export type LeadTier = 'hot' | 'warm' | 'cold';

export type ScannedCardData = {
  firstName: string;
  lastName: string;
  designation: string;
  storeName: string;
  retailerName: string;
  phone: string;
  phone2: string;
  phone3: string;
  whatsappNumber: string;
  email: string;
  website: string;
  instagramHandle: string;
  address: string;
  city: string;
  state: string;
  country: string;
  rawText: string;
};

export type QualificationData = {
  businessType: string;
  productCategory: string;
  retailerNetworkSize: string;
  multiCityDealers: YesNo | '';
  statesServed: string;
  marketingCreativesFrequency: string;
  wantsPersonalizedCreatives: YesNoMaybe | '';
  sendsFestivalCreatives: YesNo | '';
  hasMarketingTeam: YesNo | '';
  marketingTeamSize: string;
  wantsDemo: YesNo | '';
  immediateRequirement: YesNo | '';
};

export type RetailerOnboardingResult = {
  retailerId: string;
  storeName: string;
  username: string;
  password: string;
  loginUrl: string;
  logoUrl: string | null;
};

export type ExhibitionLeadForm = ScannedCardData & QualificationData;

export type ScanWizardStep = 'upload' | 'review' | 'outreach' | 'qualify';

export const EMPTY_QUALIFICATION: QualificationData = {
  businessType: '',
  productCategory: '',
  retailerNetworkSize: '',
  multiCityDealers: '',
  statesServed: '',
  marketingCreativesFrequency: '',
  wantsPersonalizedCreatives: '',
  sendsFestivalCreatives: '',
  hasMarketingTeam: '',
  marketingTeamSize: '',
  wantsDemo: '',
  immediateRequirement: '',
};

export const EMPTY_SCANNED_CARD: ScannedCardData = {
  firstName: '',
  lastName: '',
  designation: '',
  storeName: '',
  retailerName: '',
  phone: '',
  phone2: '',
  phone3: '',
  whatsappNumber: '',
  email: '',
  website: '',
  instagramHandle: '',
  address: '',
  city: '',
  state: '',
  country: '',
  rawText: '',
};

export function mergeScannedCard(extracted: Partial<ScannedCardData>): ScannedCardData {
  const base = { ...EMPTY_SCANNED_CARD, ...extracted };
  if (!base.firstName && !base.lastName && base.retailerName.trim()) {
    const parts = base.retailerName.trim().split(/\s+/);
    base.firstName = parts[0] ?? '';
    base.lastName = parts.slice(1).join(' ');
  }
  if (!base.whatsappNumber && base.phone) {
    base.whatsappNumber = base.phone;
  }
  if (!base.retailerName.trim()) {
    base.retailerName = `${base.firstName} ${base.lastName}`.trim();
  }
  return base;
}

export function toLeadPayload(card: ExhibitionLeadForm) {
  return {
    firstName: card.firstName.trim() || null,
    lastName: card.lastName.trim() || null,
    designation: card.designation.trim() || null,
    companyName: card.storeName.trim(),
    mobileNumber: card.phone.trim() || null,
    whatsappNumber: card.whatsappNumber.trim() || card.phone.trim() || null,
    email: card.email.trim() || null,
    website: card.website.trim() || null,
    instagramHandle: card.instagramHandle.trim() || null,
    address: card.address.trim() || null,
    city: card.city.trim() || null,
    state: card.state.trim() || null,
    country: card.country.trim() || null,
    businessType: card.businessType || null,
    productCategory: card.productCategory || null,
    retailerNetworkSize: card.retailerNetworkSize || null,
    multiCityDealers: card.multiCityDealers || null,
    statesServed: card.statesServed.trim() || null,
    marketingCreativesFrequency: card.marketingCreativesFrequency || null,
    wantsPersonalizedCreatives: card.wantsPersonalizedCreatives || null,
    sendsFestivalCreatives: card.sendsFestivalCreatives || null,
    hasMarketingTeam: card.hasMarketingTeam || null,
    marketingTeamSize: card.marketingTeamSize.trim() || null,
    wantsDemo: card.wantsDemo || null,
    immediateRequirement: card.immediateRequirement || null,
    rawOcrText: card.rawText.trim() || null,
  };
}
