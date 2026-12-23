/** Bootstrap account constants — used by `npm run db:seed` only. */
export const SEED_PASSWORD = '123';
export const SEED_ADMIN_PASSWORD = 'admin123';

export const SEED_MANUFACTURER = {
  username: 'mfg_admin',
  email: 'admin@mirror.app',
  companyName: 'Renus Art Pvt. Ltd.',
  addressLine1: 'Plot 12, Industrial Area',
  city: 'Bhilwara',
  state: 'Rajasthan',
  pincode: '311001',
  phone: '9876500001',
  logo: null as string | null,
};

export const SEED_ADMIN = {
  username: 'admin',
  email: 'superadmin@mirror.app',
};

export const SEED_PRIMARY_RETAILER = {
  username: 'ret_user',
  email: 'retailer@mirror.app',
  storeName: 'Suresh Sharma Store',
  retailerName: 'Suresh Sharma',
  addressLine1: 'Main Market',
  city: 'Bhilwara',
  state: 'Rajasthan',
  pincode: '',
  phone: '9876543210',
  status: 'ACTIVE' as const,
};
