export interface StructuredAddress {
  addressLine1?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  /** Legacy single-line column — read-only fallback */
  address?: string | null;
}

export function trimOrNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function formatFullAddress(source: StructuredAddress | null | undefined): string {
  if (!source) return '';
  const parts = [
    trimOrNull(source.addressLine1),
    trimOrNull(source.city),
    trimOrNull(source.state),
    trimOrNull(source.pincode),
  ].filter(Boolean) as string[];

  if (parts.length) return parts.join(', ');

  return trimOrNull(source.address) ?? '';
}

export function hasStructuredAddress(source: StructuredAddress | null | undefined): boolean {
  return Boolean(formatFullAddress(source));
}

export function normalizeAddressFields(
  input: StructuredAddress,
): Required<Pick<StructuredAddress, 'addressLine1' | 'city' | 'state' | 'pincode'>> {
  const legacy = trimOrNull(input.address);
  return {
    addressLine1: trimOrNull(input.addressLine1) ?? legacy,
    city: trimOrNull(input.city),
    state: trimOrNull(input.state),
    pincode: trimOrNull(input.pincode),
  };
}
