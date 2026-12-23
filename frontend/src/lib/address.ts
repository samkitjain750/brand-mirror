export interface StructuredAddress {
  addressLine1?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  /** Legacy combined field from API */
  address?: string | null;
}

export interface AddressFormValues {
  addressLine1: string;
  city: string;
  state: string;
  pincode: string;
}

export const ADDRESS_FIELD_LIMITS = {
  addressLine1: 120,
  city: 60,
  state: 60,
  pincode: 10,
} as const;

export const EMPTY_ADDRESS_FORM: AddressFormValues = {
  addressLine1: '',
  city: '',
  state: '',
  pincode: '',
};

export function formatFullAddress(source: StructuredAddress | null | undefined): string {
  if (!source) return '';
  const parts = [
    source.addressLine1?.trim(),
    source.city?.trim(),
    source.state?.trim(),
    source.pincode?.trim(),
  ].filter(Boolean) as string[];

  if (parts.length) return parts.join(', ');
  return source.address?.trim() ?? '';
}

export function hasAnyAddress(source: StructuredAddress | null | undefined): boolean {
  return Boolean(formatFullAddress(source));
}

function splitAddressParts(value: string) {
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function looksLikePincode(value: string) {
  return /^\d{4,8}$/.test(value);
}

/** Parse legacy comma-separated addresses when structured columns are empty. */
function parseLegacyAddress(full: string): AddressFormValues | null {
  const parts = splitAddressParts(full);
  if (!parts.length) return null;

  if (parts.length >= 4 && looksLikePincode(parts[parts.length - 1])) {
    return {
      addressLine1: parts.slice(0, parts.length - 3).join(', '),
      city: parts[parts.length - 3] ?? '',
      state: parts[parts.length - 2] ?? '',
      pincode: parts[parts.length - 1] ?? '',
    };
  }

  if (parts.length === 3) {
    if (looksLikePincode(parts[2])) {
      return {
        addressLine1: parts[0] ?? '',
        city: parts[1] ?? '',
        state: '',
        pincode: parts[2] ?? '',
      };
    }
    return {
      addressLine1: parts[0] ?? '',
      city: parts[1] ?? '',
      state: parts[2] ?? '',
      pincode: '',
    };
  }

  if (parts.length === 2) {
    return {
      addressLine1: '',
      city: parts[0] ?? '',
      state: parts[1] ?? '',
      pincode: '',
    };
  }

  return null;
}

export function addressFormFromEntity(
  entity: StructuredAddress | null | undefined,
): AddressFormValues {
  if (!entity) return { ...EMPTY_ADDRESS_FORM };

  const city = entity.city?.trim() ?? '';
  const state = entity.state?.trim() ?? '';
  const pincode = entity.pincode?.trim() ?? '';
  const line1 = entity.addressLine1?.trim() || entity.address?.trim() || '';

  if (city || state || pincode) {
    return {
      addressLine1: line1,
      city,
      state,
      pincode,
    };
  }

  if (line1.includes(',')) {
    const parsed = parseLegacyAddress(line1);
    if (parsed) return parsed;
  }

  return {
    addressLine1: line1,
    city: '',
    state: '',
    pincode: '',
  };
}

export function addressFormToPayload(form: AddressFormValues): AddressFormValues {
  return {
    addressLine1: form.addressLine1.trim(),
    city: form.city.trim(),
    state: form.state.trim(),
    pincode: form.pincode.trim(),
  };
}

export function addressValidationMessage(form: AddressFormValues): string | null {
  if (form.addressLine1.length > ADDRESS_FIELD_LIMITS.addressLine1) {
    return `Address line 1 must be at most ${ADDRESS_FIELD_LIMITS.addressLine1} characters.`;
  }
  if (form.city.length > ADDRESS_FIELD_LIMITS.city) {
    return `City must be at most ${ADDRESS_FIELD_LIMITS.city} characters.`;
  }
  if (form.state.length > ADDRESS_FIELD_LIMITS.state) {
    return `State must be at most ${ADDRESS_FIELD_LIMITS.state} characters.`;
  }
  if (form.pincode.length > ADDRESS_FIELD_LIMITS.pincode) {
    return `Pincode must be at most ${ADDRESS_FIELD_LIMITS.pincode} characters.`;
  }
  return null;
}

export function isAddressFormValid(form: AddressFormValues): boolean {
  return addressValidationMessage(form) === null;
}

export function addressFormsEqual(a: AddressFormValues, b: AddressFormValues): boolean {
  return (
    a.addressLine1 === b.addressLine1 &&
    a.city === b.city &&
    a.state === b.state &&
    a.pincode === b.pincode
  );
}
