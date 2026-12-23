import { findManufacturerById } from '../../db/manufacturers.js';
import { findRetailerById } from '../../db/retailers.js';
import {
  findTemplateByNameForManufacturer,
  findTemplateForManufacturer,
  getTemplateWithRelations,
} from '../../db/templates.js';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';
import { formatFullAddress } from '../../utils/address.js';
import { resolvePitchManufacturerId } from '../../utils/pitchManufacturer.js';
import { resolveRetailerLogo } from '../../utils/storeLogo.js';
import { listBrandLogos } from '../assets/brandLogos.service.js';
import type { EditorJson } from '../../types/index.js';

async function resolveThankYouTemplate(manufacturerId: string) {
  if (env.PITCH_THANK_YOU_TEMPLATE_ID) {
    const byId = await findTemplateForManufacturer(manufacturerId, env.PITCH_THANK_YOU_TEMPLATE_ID);
    if (byId) return byId;
  }

  const byName = await findTemplateByNameForManufacturer(
    manufacturerId,
    env.PITCH_THANK_YOU_TEMPLATE_NAME,
  );
  if (byName) return byName;

  throw new AppError(
    404,
    `Thank-you template "${env.PITCH_THANK_YOU_TEMPLATE_NAME}" not found for pitch manufacturer. Create a template with that exact name under mfg_admin, or run: npm run db:seed-pitch-thank-you`,
  );
}

async function buildThankYouPreview(resolvedRetailer: {
  storeName: string;
  retailerName: string;
  phone: string;
  address: string;
  logo?: string | null;
}) {
  const manufacturerId = await resolvePitchManufacturerId();
  const templateRecord = await resolveThankYouTemplate(manufacturerId);
  const template = await getTemplateWithRelations(templateRecord.id);
  if (!template) {
    throw new AppError(404, 'Thank-you template not found');
  }

  const manufacturerRecord = await findManufacturerById(manufacturerId);
  const manufacturerLogos = manufacturerRecord
    ? await listBrandLogos(manufacturerRecord.id, manufacturerRecord.logo)
    : [];

  let manufacturerLogo = manufacturerRecord?.logo ?? template.manufacturer?.logo ?? null;
  if (!manufacturerLogo && manufacturerLogos.length) {
    manufacturerLogo =
      manufacturerLogos.find((logo) => logo.isPrimary)?.url ?? manufacturerLogos[0]?.url ?? null;
  }

  const storeName = resolvedRetailer.storeName.trim() || 'Retailer';
  const retailerName = resolvedRetailer.retailerName.trim() || storeName;

  return {
    template: {
      id: template.id,
      manufacturerId: template.manufacturerId,
      name: template.name,
      caption: template.caption,
      backgroundImage: template.backgroundImage,
      visibility: template.visibility,
      publishScope: template.publishScope,
      targetGroups: template.targetGroups,
      editorJson: template.editorJson,
      createdAt: template.createdAt,
      updatedAt: template.updatedAt,
      manufacturer: template.manufacturer
        ? {
            companyName: template.manufacturer.companyName,
            logo: template.manufacturer.logo,
            address: template.manufacturer.address,
          }
        : undefined,
    },
    editorJson: template.editorJson as EditorJson,
    resolved: {
      manufacturerLogo,
      manufacturerLogos: manufacturerLogos.map((logo) => ({
        id: logo.id,
        name: logo.name,
        url: logo.url,
        isPrimary: logo.isPrimary,
      })),
      manufacturerName: manufacturerRecord?.companyName ?? '',
      manufacturerAddress: formatFullAddress(manufacturerRecord) || '',
      manufacturerPhone: manufacturerRecord?.phone ?? '',
      retailerLogo: resolveRetailerLogo(resolvedRetailer.logo ?? null, storeName),
      retailerName,
      storeName,
      retailerAddress: resolvedRetailer.address.trim(),
      retailerPhone: resolvedRetailer.phone.trim(),
    },
  };
}

export async function getOutreachCardPreview(retailerId: string) {
  const manufacturerId = await resolvePitchManufacturerId();
  const retailer = await findRetailerById(retailerId);

  if (!retailer || retailer.manufacturerId !== manufacturerId) {
    throw new AppError(404, 'Retailer not found');
  }

  return buildThankYouPreview({
    storeName: retailer.storeName,
    retailerName: retailer.retailerName?.trim() || retailer.storeName,
    phone: retailer.phone ?? '',
    address: formatFullAddress(retailer) || retailer.address || '',
    logo: retailer.logo,
  });
}

export type GuestOutreachCardFields = {
  storeName: string;
  retailerName?: string;
  phone?: string;
  address?: string;
};

/** Thank-you card preview using scanned card fields — no retailer profile required. */
export async function getGuestOutreachCardPreview(input: GuestOutreachCardFields) {
  const storeName = input.storeName.trim();
  if (!storeName) {
    throw new AppError(400, 'Store name is required for the thank-you card');
  }

  return buildThankYouPreview({
    storeName,
    retailerName: input.retailerName?.trim() || storeName,
    phone: input.phone?.trim() || '',
    address: input.address?.trim() || '',
  });
}
