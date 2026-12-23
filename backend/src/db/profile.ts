import { parseJson, queryOne } from './client.js';
import { listManufacturerLogos } from './manufacturers.js';
import { findManufacturerByUserId } from './manufacturers.js';
import { findRetailerWithManufacturerByUserId, mapRetailerWithManufacturer } from './retailers.js';
import { findUserById } from './users.js';
import { findUserSecurityById } from './userSecurity.js';
import { buildUserSecurityFields } from '../utils/userSecurityPayload.js';

export async function getUserProfile(userId: string) {
  const user = await findUserById(userId);
  if (!user) return null;

  let manufacturer = null;
  let retailer = null;

  if (user.role === 'MANUFACTURER' || user.role === 'ADMIN') {
    const mfg = await findManufacturerByUserId(userId);
    if (mfg) {
      const logos = await listManufacturerLogos(mfg.id);
      manufacturer = { ...mfg, logos };
    }
  }

  if (user.role === 'RETAILER') {
    const row = await findRetailerWithManufacturerByUserId(userId);
    if (row) retailer = mapRetailerWithManufacturer(row);
  }

  const securityUser = await findUserSecurityById(userId);
  const security = buildUserSecurityFields(securityUser ?? undefined);

  return {
    id: user.id,
    username: user.username,
    role: user.role,
    ...security,
    manufacturer,
    retailer,
  };
}
