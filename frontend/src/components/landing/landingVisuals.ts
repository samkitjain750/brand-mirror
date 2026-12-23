/** Marketing visuals served from /public/landing */

/** Marketing visuals served from /public/landing/creatives (JPEG, optimized for web) */

export const LANDING_CREATIVES = [
  { id: 'ganesha', name: 'Ganesha Festival', image: '/landing/creatives/ganesha.jpg', retailers: 31 },
  { id: 'elegant', name: 'Elegant Series', image: '/landing/creatives/elegant-series.jpg', retailers: 24 },
  { id: 'necklace', name: 'Necklace Collection', image: '/landing/creatives/necklace-1.jpg', retailers: 18 },
  { id: 'tops', name: 'New Arrivals', image: '/landing/creatives/tops.jpg', retailers: 12 },
] as const;

export const LANDING_TEMPLATES = [
  { name: 'Ganesha Festival', image: '/landing/creatives/ganesha.jpg', retailers: 31 },
  { name: 'Elegant Series', image: '/landing/creatives/elegant-series.jpg', retailers: 24 },
  { name: 'New Arrivals', image: '/landing/creatives/tops.jpg', retailers: 12 },
] as const;

export const HERO_CAMPAIGN = {
  name: 'Ganesha Festival',
  image: '/landing/creatives/ganesha.jpg',
  retailers: 31,
  downloads: 128,
};

export const HERO_SHOWCASE_CARDS = [
  {
    id: 'ganesha',
    title: 'Ganesha Festival',
    image: '/landing/creatives/ganesha.jpg',
    retailers: 31,
  },
  {
    id: 'tops',
    title: 'New Arrival Collection',
    image: '/landing/creatives/tops.jpg',
    retailers: 12,
  },
  {
    id: 'elegant',
    title: 'Elegant Series',
    image: '/landing/creatives/elegant-series.jpg',
    retailers: 24,
  },
] as const;

const RETAILER_LOGO_BASE = '/landing/retailer-logos';

export const COMPANY_LOGOS = [
  { name: 'Silvorium', initials: 'SV', color: '#7B4DFF', image: `${RETAILER_LOGO_BASE}/silvorium.jpg` },
  {
    name: 'Silverado Jewels',
    initials: 'SJ',
    color: '#2F7DFF',
    image: `${RETAILER_LOGO_BASE}/silvarado-jewellers.jpg`,
  },
  { name: 'Kiran Fashion', initials: 'KF', color: '#5BE7FF', image: `${RETAILER_LOGO_BASE}/kiran-fashion.jpg` },
  { name: 'Metro Retail', initials: 'MR', color: '#F59E0B', image: `${RETAILER_LOGO_BASE}/metro.jpg` },
  { name: 'Rajat Gems', initials: 'RG', color: '#EC4899', image: `${RETAILER_LOGO_BASE}/rajat.jpg` },
  { name: 'Vogue Stores', initials: 'VS', color: '#10B981', image: `${RETAILER_LOGO_BASE}/vogue.jpg` },
] as const;
