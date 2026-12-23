import { findManufacturerById, findManufacturerByUserId } from '../db/manufacturers.js';
import { findUserByUsername } from '../db/users.js';
import { env } from '../config/env.js';
import { AppError } from './AppError.js';

export async function resolvePitchManufacturerId(): Promise<string> {
  if (env.PITCH_MANUFACTURER_ID) {
    const manufacturer = await findManufacturerById(env.PITCH_MANUFACTURER_ID);
    if (!manufacturer) {
      throw new AppError(500, 'Pitch manufacturer not configured');
    }
    return manufacturer.id;
  }

  const user = await findUserByUsername(env.PITCH_MANUFACTURER_USERNAME);
  if (!user) {
    throw new AppError(500, 'Pitch manufacturer account not found');
  }

  const manufacturer = await findManufacturerByUserId(user.id);
  if (!manufacturer) {
    throw new AppError(500, 'Pitch manufacturer profile not found');
  }

  return manufacturer.id;
}
