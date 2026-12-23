/**
 * Bootstrap RCM manufacturer account (idempotent).
 * Usage: npm run db:seed-rcm
 */
import bcrypt from 'bcryptjs';
import { disconnectDatabase } from '../src/db/client.js';
import { Role } from '../src/db/enums.js';
import {
  createManufacturer,
  findManufacturerByUserId,
  updateManufacturer,
} from '../src/db/manufacturers.js';
import { createUser, findUserByUsername, updateUserPassword } from '../src/db/users.js';

const RCM = {
  username: 'rcm_admin',
  email: 'admin@rcm.app',
  password: '123',
  companyName: 'RCM',
  contactName: 'RCM Admin',
  phone: '9876500002',
  addressLine1: '',
  city: '',
  state: '',
  pincode: '',
} as const;

async function main() {
  const passwordHash = await bcrypt.hash(RCM.password, 12);

  const existing = await findUserByUsername(RCM.username);
  const user =
    existing ??
    (await createUser({
      username: RCM.username,
      email: RCM.email,
      passwordHash,
      role: Role.MANUFACTURER,
    }));

  if (!user) throw new Error('Failed to create RCM manufacturer user');
  if (existing) await updateUserPassword(user.id, passwordHash);

  let manufacturer = await findManufacturerByUserId(user.id);
  if (!manufacturer) {
    manufacturer = await createManufacturer({
      userId: user.id,
      companyName: RCM.companyName,
      contactName: RCM.contactName,
      contactEmail: RCM.email,
      phone: RCM.phone,
      addressLine1: RCM.addressLine1 || null,
      city: RCM.city || null,
      state: RCM.state || null,
      pincode: RCM.pincode || null,
      logo: null,
      plan: 'PROFESSIONAL',
    });
  } else {
    await updateManufacturer(manufacturer.id, {
      companyName: RCM.companyName,
      logo: manufacturer.logo,
      addressLine1: RCM.addressLine1 || null,
      city: RCM.city || null,
      state: RCM.state || null,
      pincode: RCM.pincode || null,
      phone: RCM.phone,
    });
  }

  if (!manufacturer) throw new Error('Failed to create RCM manufacturer profile');

  console.log('RCM manufacturer ready:');
  console.log(`  Company:  ${RCM.companyName}`);
  console.log(`  Username: ${RCM.username}`);
  console.log(`  Password: ${RCM.password}`);
  console.log(`  ID:       ${manufacturer.id}`);
  console.log(`  Login:    /login`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
