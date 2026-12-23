import { findPhoneConflict } from '../db/contactLookup.js';
import { findUserByEmail, findUserByEmailExcludingId } from '../db/users.js';
import { AppError } from './AppError.js';
import { normalizePhoneDigits } from './phone.js';

export async function ensureEmailAvailable(
  email: string | null | undefined,
  excludeUserId?: string,
): Promise<void> {
  const trimmed = email?.trim();
  if (!trimmed) return;

  const normalized = trimmed.toLowerCase();
  const existing = excludeUserId
    ? await findUserByEmailExcludingId(normalized, excludeUserId)
    : await findUserByEmail(normalized);
  if (existing) {
    throw new AppError(409, 'Email already in use');
  }
}

export async function ensurePhoneAvailable(
  phone: string | null | undefined,
  exclude?: { retailerId?: string; manufacturerId?: string },
): Promise<void> {
  if (!normalizePhoneDigits(phone)) return;

  const conflict = await findPhoneConflict(phone!, exclude);
  if (conflict) {
    throw new AppError(409, 'Phone number already in use');
  }
}

export async function isEmailAvailable(
  email: string,
  excludeUserId?: string,
): Promise<boolean> {
  try {
    await ensureEmailAvailable(email, excludeUserId);
    return true;
  } catch (err) {
    if (err instanceof AppError && err.statusCode === 409) return false;
    throw err;
  }
}

export async function isPhoneAvailable(
  phone: string,
  exclude?: { retailerId?: string; manufacturerId?: string },
): Promise<boolean> {
  try {
    await ensurePhoneAvailable(phone, exclude);
    return true;
  } catch (err) {
    if (err instanceof AppError && err.statusCode === 409) return false;
    throw err;
  }
}
