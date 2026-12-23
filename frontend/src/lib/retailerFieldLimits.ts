import {
  ADDRESS_FIELD_LIMITS,
  type AddressFormValues,
  addressValidationMessage as structuredAddressValidationMessage,
  isAddressFormValid,
} from '@/lib/address';

export const RETAILER_STORE_NAME_MIN = 2;
export const RETAILER_STORE_NAME_MAX = 30;
export const RETAILER_NAME_MIN = 2;
export const RETAILER_NAME_MAX = 60;
/** @deprecated Use ADDRESS_FIELD_LIMITS.addressLine1 */
export const RETAILER_ADDRESS_MAX = ADDRESS_FIELD_LIMITS.addressLine1;

export function isStoreNameValid(value: string) {
  const len = value.trim().length;
  return len >= RETAILER_STORE_NAME_MIN && len <= RETAILER_STORE_NAME_MAX;
}

export function storeNameValidationMessage(value: string) {
  const len = value.trim().length;
  if (len < RETAILER_STORE_NAME_MIN) {
    return `Store name must be at least ${RETAILER_STORE_NAME_MIN} characters.`;
  }
  if (len > RETAILER_STORE_NAME_MAX) {
    return `Store name must be at most ${RETAILER_STORE_NAME_MAX} characters.`;
  }
  return null;
}

export function isRetailerNameValid(value: string) {
  const len = value.trim().length;
  return len >= RETAILER_NAME_MIN && len <= RETAILER_NAME_MAX;
}

export function retailerNameValidationMessage(value: string) {
  const len = value.trim().length;
  if (len < RETAILER_NAME_MIN) {
    return `Retailer name must be at least ${RETAILER_NAME_MIN} characters.`;
  }
  if (len > RETAILER_NAME_MAX) {
    return `Retailer name must be at most ${RETAILER_NAME_MAX} characters.`;
  }
  return null;
}

/** Validates retailer name only when the user entered a value (field is optional). */
export function optionalRetailerNameValidationMessage(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  return retailerNameValidationMessage(trimmed);
}

export function addressValidationMessage(form: AddressFormValues) {
  return structuredAddressValidationMessage(form);
}

export function isAddressValid(form: AddressFormValues) {
  return isAddressFormValid(form);
}
