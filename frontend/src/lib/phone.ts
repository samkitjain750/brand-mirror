export const PHONE_DIGIT_LENGTH = 10;

export function stripPhoneInput(value: string): string {
  return value.replace(/\D/g, '').slice(0, PHONE_DIGIT_LENGTH);
}

export function phoneDigitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

export function isPhoneValid(digits: string): boolean {
  return digits.length === 0 || digits.length === PHONE_DIGIT_LENGTH;
}

export function phoneValidationMessage(digits: string): string | null {
  if (!digits) return null;
  if (digits.length < PHONE_DIGIT_LENGTH) {
    return `Phone number must be ${PHONE_DIGIT_LENGTH} digits.`;
  }
  if (digits.length > PHONE_DIGIT_LENGTH) {
    return `Phone number must be ${PHONE_DIGIT_LENGTH} digits.`;
  }
  return null;
}
