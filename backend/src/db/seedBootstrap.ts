import bcrypt from 'bcryptjs';
import { disconnectDatabase } from './client.js';
import { Role } from './enums.js';
import {
  createManufacturer,
  findManufacturerByUserId,
  updateManufacturer,
} from './manufacturers.js';
import { createRetailer, findRetailerByUserId } from './retailers.js';
import { createUser, findUserByUsername, updateUserPassword } from './users.js';
import { markEmailVerified } from './userSecurity.js';
import {
  SEED_ADMIN,
  SEED_ADMIN_PASSWORD,
  SEED_MANUFACTURER,
  SEED_PASSWORD,
  SEED_PRIMARY_RETAILER,
} from './seedData.js';
import type { RetailerStatus } from './enums.js';

/** Minimal production-safe accounts — no sample templates, groups, or analytics. */
export async function runBootstrapSeed() {
  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 12);
  const adminPasswordHash = await bcrypt.hash(SEED_ADMIN_PASSWORD, 12);

  const existingMfg = await findUserByUsername(SEED_MANUFACTURER.username);
  const mfgUser =
    existingMfg ??
    (await createUser({
      username: SEED_MANUFACTURER.username,
      email: SEED_MANUFACTURER.email,
      passwordHash,
      role: Role.MANUFACTURER,
    }));
  if (!mfgUser) throw new Error('Failed to create manufacturer user');
  if (existingMfg) await updateUserPassword(mfgUser.id, passwordHash);

  let manufacturer = await findManufacturerByUserId(mfgUser.id);
  if (!manufacturer) {
    manufacturer = await createManufacturer({
      userId: mfgUser.id,
      companyName: SEED_MANUFACTURER.companyName,
      addressLine1: SEED_MANUFACTURER.addressLine1,
      city: SEED_MANUFACTURER.city,
      state: SEED_MANUFACTURER.state,
      pincode: SEED_MANUFACTURER.pincode,
      phone: SEED_MANUFACTURER.phone,
      logo: null,
    });
  } else {
    await updateManufacturer(manufacturer.id, {
      companyName: SEED_MANUFACTURER.companyName,
      logo: manufacturer.logo,
      addressLine1: SEED_MANUFACTURER.addressLine1,
      city: SEED_MANUFACTURER.city,
      state: SEED_MANUFACTURER.state,
      pincode: SEED_MANUFACTURER.pincode,
      phone: SEED_MANUFACTURER.phone,
    });
  }

  let adminUser = await findUserByUsername(SEED_ADMIN.username);
  if (!adminUser) {
    await createUser({
      username: SEED_ADMIN.username,
      email: SEED_ADMIN.email,
      passwordHash: adminPasswordHash,
      role: Role.SUPER_ADMIN,
    });
  } else {
    await updateUserPassword(adminUser.id, adminPasswordHash);
  }

  const primaryRetailer = SEED_PRIMARY_RETAILER;
  const existingRet = await findUserByUsername(primaryRetailer.username);
  const retUser =
    existingRet ??
    (await createUser({
      username: primaryRetailer.username,
      email: primaryRetailer.email,
      passwordHash,
      role: Role.RETAILER,
    }));
  if (!retUser) throw new Error('Failed to create retailer user');
  if (existingRet) {
    await updateUserPassword(retUser.id, passwordHash);
  } else {
    await markEmailVerified(retUser.id);
  }

  if (!manufacturer) throw new Error('Manufacturer bootstrap failed');

  const retailer = await findRetailerByUserId(retUser.id);
  if (!retailer) {
    await createRetailer({
      userId: retUser.id,
      manufacturerId: manufacturer.id,
      storeName: primaryRetailer.storeName,
      retailerName: primaryRetailer.retailerName,
      addressLine1: primaryRetailer.addressLine1,
      city: primaryRetailer.city,
      state: primaryRetailer.state,
      pincode: primaryRetailer.pincode,
      phone: primaryRetailer.phone,
      status: (primaryRetailer.status ?? 'ACTIVE') as RetailerStatus,
    });
  }

  console.log('Bootstrap seed completed (accounts only).');
  console.log(`  Manufacturer: ${SEED_MANUFACTURER.username} / ${SEED_PASSWORD}`);
  console.log(`  Retailer:     ${primaryRetailer.username} / ${SEED_PASSWORD}`);
  console.log(`  Admin:        ${SEED_ADMIN.username} / ${SEED_ADMIN_PASSWORD}`);
}
