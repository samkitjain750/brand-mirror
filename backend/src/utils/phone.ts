/** Indian mobile numbers — stored and compared as 10 digits only. */
export const PHONE_DIGIT_LENGTH = 10;

/** Digits-only form for comparing phone values across retailers and manufacturers. */
export function normalizePhoneDigits(phone: string | null | undefined): string | null {
  if (phone == null || !String(phone).trim()) return null;
  const digits = String(phone).replace(/\D/g, '');
  return digits.length > 0 ? digits : null;
}

export function isValidPhoneDigits(phone: string | null | undefined): boolean {
  const digits = normalizePhoneDigits(phone);
  return digits !== null && digits.length === PHONE_DIGIT_LENGTH;
}

/** Returns normalized 10-digit phone or undefined when empty; throws AppError message via caller. */
export function parseOptionalPhone(phone: string | null | undefined): string | undefined {
  if (phone == null || !String(phone).trim()) return undefined;
  const digits = normalizePhoneDigits(phone);
  if (!digits || digits.length !== PHONE_DIGIT_LENGTH) {
    return undefined; // validation layer reports error
  }
  return digits;
}

export function formatPhoneForStorage(phone: string | null | undefined): string | null {
  const parsed = parseOptionalPhone(phone);
  return parsed ?? null;
}
