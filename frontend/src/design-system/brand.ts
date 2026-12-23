/** Brand Mirror design tokens — single source for colors used in JS/charts. */
export const brand = {
  blue: '#2F7DFF',
  purple: '#7B4DFF',
  cyan: '#5BE7FF',
  indigo: '#6366F1',
  bgPrimary: '#020817',
  bgSecondary: '#071225',
  cardBg: '#0B1730',
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#EF4444',
  gradient: 'linear-gradient(135deg, #2F7DFF 0%, #7B4DFF 100%)',
} as const;

export const chartColors = {
  downloads: brand.blue,
  shares: brand.purple,
  retailers: brand.cyan,
} as const;

export const productName = 'Brand Mirror';
export const productTagline = 'Co-Branded Marketing Platform';
export const productSlogan = 'Brand Distribution OS';

export const contactEmail = 'socialsolicitor.in@gmail.com';
export const contactPhone = '9380020933';
export const contactPhoneDisplay = contactPhone;
export const contactMailto = `mailto:${contactEmail}`;
export const contactTel = `tel:+91${contactPhone}`;
