import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { Role } from '../../db/enums.js';
import { createRetailer, updateRetailer } from '../../db/retailers.js';
import { createUser } from '../../db/users.js';
import { withTransaction } from '../../db/client.js';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';
import { ensureEmailAvailable, ensurePhoneAvailable } from '../../utils/contactUniqueness.js';
import { formatPhoneForStorage } from '../../utils/phone.js';
import { processAndUploadImage } from '../../utils/imageProcessor.js';
import { generatePitchRetailerUsername } from '../../utils/pitchUsername.js';
import { resolvePitchManufacturerId } from '../../utils/pitchManufacturer.js';
import type { OnboardRetailerInput } from './onboardRetailer.validation.js';

function pitchPassword(): string {
  const nextPassword = crypto.randomBytes(5).toString('base64url');
  return (nextPassword + '1A').slice(0, 10);
}

export async function onboardRetailerFromScan(
  input: OnboardRetailerInput,
  logoFile?: Express.Multer.File,
) {
  const manufacturerId = await resolvePitchManufacturerId();
  const username = await generatePitchRetailerUsername(input.storeName);
  const password = pitchPassword();
  const normalizedEmail = input.email?.trim() ? input.email.trim().toLowerCase() : null;

  await ensureEmailAvailable(normalizedEmail);
  const phone = formatPhoneForStorage(input.phone);
  await ensurePhoneAvailable(phone);

  const passwordHash = await bcrypt.hash(password, 12);
  const retailerName = input.retailerName?.trim() || input.storeName.trim();

  const retailer = await withTransaction(async (conn) => {
    const newUser = await createUser(
      { username, email: normalizedEmail, passwordHash, role: Role.RETAILER },
      conn,
    );
    if (!newUser) throw new AppError(500, 'Failed to create retailer account');

    return createRetailer(
      {
        userId: newUser.id,
        manufacturerId,
        storeName: input.storeName.trim(),
        retailerName,
        phone,
        address: input.address?.trim() || null,
        city: input.city?.trim() || null,
        state: input.state?.trim() || null,
        pincode: input.pincode?.trim() || null,
      },
      conn,
    );
  });

  if (!retailer) throw new AppError(500, 'Failed to create retailer profile');

  let logoUrl: string | null = null;
  if (logoFile) {
    const processed = await processAndUploadImage(logoFile, 'logos', {
      maxWidth: 512,
      maxHeight: 512,
    });
    logoUrl = processed.url;
    await updateRetailer(retailer.id, { logo: logoUrl });
  }

  const loginUrl = `${env.PITCH_LOGIN_BASE_URL}/login?id=${encodeURIComponent(username)}&pass=${encodeURIComponent(password)}`;

  return {
    retailerId: retailer.id,
    storeName: retailer.storeName,
    username,
    password,
    loginUrl,
    logoUrl,
  };
}
