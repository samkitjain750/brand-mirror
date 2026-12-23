import type { StructuredAddress } from '../utils/address.js';
import { formatFullAddress, normalizeAddressFields } from '../utils/address.js';

export type AddressColumnValues = {
  addressLine1: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  address: string | null;
};

export function toAddressColumns(input: StructuredAddress): AddressColumnValues {
  const normalized = normalizeAddressFields(input);
  return {
    ...normalized,
    address: formatFullAddress(normalized),
  };
}

export const ADDRESS_UPDATE_SQL =
  'addressLine1 = ?, city = ?, state = ?, pincode = ?, address = ?';
