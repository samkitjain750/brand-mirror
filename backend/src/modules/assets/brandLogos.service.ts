import {
  clearPrimaryManufacturerLogos,
  countManufacturerLogos,
  createManufacturerLogo,
  deleteManufacturerLogo,
  findFirstManufacturerLogo,
  findManufacturerById,
  findManufacturerByUserId,
  findManufacturerLogo,
  listManufacturerLogos,
  setManufacturerLogo,
  setPrimaryManufacturerLogo,
} from '../../db/manufacturers.js';
import { AppError } from '../../utils/AppError.js';

export const MAX_BRAND_LOGOS = 3;

export async function getManufacturerIdForUser(userId: string) {
  const manufacturer = await findManufacturerByUserId(userId);
  if (!manufacturer) throw new AppError(404, 'Manufacturer profile not found');
  return manufacturer;
}

export async function syncPrimaryManufacturerLogo(manufacturerId: string) {
  const primary = await findFirstManufacturerLogo(manufacturerId, true);
  const fallback = primary ?? (await findFirstManufacturerLogo(manufacturerId));
  await setManufacturerLogo(manufacturerId, fallback?.url ?? null);
  return fallback?.url ?? null;
}

export async function ensureBrandLogosMigrated(manufacturerId: string, legacyLogo?: string | null) {
  const count = await countManufacturerLogos(manufacturerId);
  if (count === 0 && legacyLogo) {
    await createManufacturerLogo({
      manufacturerId,
      name: 'Primary logo',
      url: legacyLogo,
      isPrimary: true,
      sortOrder: 0,
    });
  }
}

export async function listBrandLogos(manufacturerId: string, legacyLogo?: string | null) {
  await ensureBrandLogosMigrated(manufacturerId, legacyLogo);
  return listManufacturerLogos(manufacturerId);
}

export async function addBrandLogo(manufacturerId: string, url: string, legacyLogo?: string | null) {
  await ensureBrandLogosMigrated(manufacturerId, legacyLogo);
  const count = await countManufacturerLogos(manufacturerId);
  if (count >= MAX_BRAND_LOGOS) {
    throw new AppError(400, `You can upload up to ${MAX_BRAND_LOGOS} brand logos`);
  }

  const isFirst = count === 0;
  const logo = await createManufacturerLogo({
    manufacturerId,
    name: `Logo ${count + 1}`,
    url,
    isPrimary: isFirst,
    sortOrder: count,
  });

  if (isFirst && logo) {
    await setManufacturerLogo(manufacturerId, url);
  }

  return logo;
}

export async function deleteBrandLogo(manufacturerId: string, logoId: string) {
  const existing = await findManufacturerLogo(manufacturerId, logoId);
  if (!existing) throw new AppError(404, 'Logo not found');

  await deleteManufacturerLogo(logoId);

  if (existing.isPrimary) {
    const next = await findFirstManufacturerLogo(manufacturerId);
    if (next) await setPrimaryManufacturerLogo(manufacturerId, next.id);
  }

  await syncPrimaryManufacturerLogo(manufacturerId);
}

export async function setPrimaryBrandLogo(manufacturerId: string, logoId: string) {
  const existing = await findManufacturerLogo(manufacturerId, logoId);
  if (!existing) throw new AppError(404, 'Logo not found');

  await setPrimaryManufacturerLogo(manufacturerId, logoId);
  await syncPrimaryManufacturerLogo(manufacturerId);
  return existing;
}
