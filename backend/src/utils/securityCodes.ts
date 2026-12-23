export const OTP_EXPIRY_MINUTES = 10;
export const RESET_EXPIRY_MINUTES = 15;
export const MAX_OTP_ATTEMPTS = 5;
export const MAX_RESET_REQUESTS_PER_HOUR = 3;
export const RESEND_COOLDOWN_SECONDS = 60;

export function generateSixDigitCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

export function isExpired(expiry: Date | null | undefined): boolean {
  if (!expiry) return true;
  return new Date(expiry) < new Date();
}

export function isPlaceholderRetailerEmail(email: string | null | undefined): boolean {
  return !email || email.endsWith('@mirror.retailer');
}
