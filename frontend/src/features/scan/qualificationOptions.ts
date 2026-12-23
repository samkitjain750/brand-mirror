export const BUSINESS_TYPES = [
  'Manufacturer',
  'Wholesaler',
  'Distributor',
  'Importer',
  'Exporter',
  'Retail Chain',
  'Brand Owner',
  'Others',
] as const;

export const PRODUCT_CATEGORIES = [
  'Silver Jewellery',
  'Gold Jewellery',
  'Diamond Jewellery',
  'Gemstones',
  'Bullion',
  'Packaging',
  'Machinery',
  'Others',
] as const;

export const RETAILER_NETWORK_SIZES = [
  'Less than 25',
  '25–100',
  '100–500',
  '500–1000',
  '1000+',
] as const;

export const STATES_COUNT_OPTIONS = [
  '1 state',
  '2–3 states',
  '4–6 states',
  '7–10 states',
  '10+ states',
] as const;

export const CREATIVES_FREQUENCY = ['Regularly', 'Occasionally', 'Rarely', 'Never'] as const;

export const YES_NO = ['Yes', 'No'] as const;
export const YES_NO_MAYBE = ['Yes', 'No', 'Maybe'] as const;

export const KILLER_QUESTIONS = [
  {
    key: 'retailerNetworkSize' as const,
    label: 'Approximately how many regular retailers/dealers buy from you?',
    required: true,
  },
  {
    key: 'sendsFestivalCreatives' as const,
    label:
      'Do you currently send festival, offer, product launch or branding creatives to your retailers/dealers?',
    required: true,
  },
  {
    key: 'wantsPersonalizedCreatives' as const,
    label:
      'Would you like retailers to automatically receive personalized creatives with their own branding?',
    required: true,
  },
];
