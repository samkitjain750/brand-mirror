import { Response } from 'express';
import { recordAssetActivityEvent } from '../../db/assetActivityEvents.js';
import { upsertAssetShareDownload, upsertAssetShareShare } from '../../db/assetShares.js';
import { findRetailerByUserId } from '../../db/retailers.js';
import { findTemplateById } from '../../db/templates.js';
import { asyncHandler } from '../../utils/errorHandler.js';
import { processAndUploadImage } from '../../utils/imageProcessor.js';
import { processAndUploadBackground } from '../../utils/backgroundProcessor.js';
import { paramId } from '../../utils/params.js';
import { AuthenticatedRequest } from '../../types/index.js';
import { AppError } from '../../utils/AppError.js';
import { updateRetailerLogoByUserId } from '../../db/retailers.js';
import {
  addBrandLogo,
  deleteBrandLogo,
  getManufacturerIdForUser,
  listBrandLogos,
  setPrimaryBrandLogo,
} from './brandLogos.service.js';

export const uploadAsset = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.file) {
    throw new AppError(400, 'No file uploaded');
  }

  const folder = (req.body.folder as string) || 'assets';
  const processed = await processAndUploadImage(req.file, folder);

  res.status(201).json({ success: true, data: processed });
});

export const uploadLogo = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.file) {
    throw new AppError(400, 'No file uploaded');
  }

  const processed = await processAndUploadImage(req.file, 'logos', {
    maxWidth: 512,
    maxHeight: 512,
  });

  const user = req.user!;

  if (user.role === 'MANUFACTURER' || user.role === 'ADMIN') {
    const manufacturer = await getManufacturerIdForUser(user.userId);
    await addBrandLogo(manufacturer.id, processed.url, manufacturer.logo);
  } else if (user.role === 'RETAILER') {
    await updateRetailerLogoByUserId(user.userId, processed.url);
  }

  res.json({ success: true, data: processed });
});

export const uploadBackground = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.file) {
    throw new AppError(400, 'No file uploaded');
  }

  const processed = await processAndUploadBackground(req.file);

  res.json({ success: true, data: processed });
});

export const trackDownload = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const templateId = paramId(req.params.templateId);
  const retailer = await findRetailerByUserId(req.user!.userId);

  if (!retailer) {
    throw new AppError(404, 'Retailer profile not found');
  }

  const template = await findTemplateById(templateId);
  if (!template) throw new AppError(404, 'Template not found');

  await upsertAssetShareDownload(templateId, retailer.id);
  await recordAssetActivityEvent(templateId, retailer.id, 'download');

  res.json({ success: true, message: 'Download tracked' });
});

export const trackShare = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const templateId = paramId(req.params.templateId);
  const retailer = await findRetailerByUserId(req.user!.userId);

  if (!retailer) {
    throw new AppError(404, 'Retailer profile not found');
  }

  const template = await findTemplateById(templateId);
  if (!template) throw new AppError(404, 'Template not found');

  await upsertAssetShareShare(templateId, retailer.id);
  await recordAssetActivityEvent(templateId, retailer.id, 'share');

  res.json({ success: true, message: 'Share tracked' });
});

export const getBrandLogos = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  if (user.role !== 'MANUFACTURER' && user.role !== 'ADMIN') {
    throw new AppError(403, 'Brand logos are only available for manufacturers');
  }

  const manufacturer = await getManufacturerIdForUser(user.userId);
  const logos = await listBrandLogos(manufacturer.id, manufacturer.logo);
  res.json({ success: true, data: logos });
});

export const createBrandLogo = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.file) throw new AppError(400, 'No file uploaded');

  const user = req.user!;
  if (user.role !== 'MANUFACTURER' && user.role !== 'ADMIN') {
    throw new AppError(403, 'Brand logos are only available for manufacturers');
  }

  const processed = await processAndUploadImage(req.file, 'logos', {
    maxWidth: 512,
    maxHeight: 512,
  });

  const manufacturer = await getManufacturerIdForUser(user.userId);
  const logo = await addBrandLogo(manufacturer.id, processed.url, manufacturer.logo);
  res.status(201).json({ success: true, data: logo });
});

export const removeBrandLogo = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  if (user.role !== 'MANUFACTURER' && user.role !== 'ADMIN') {
    throw new AppError(403, 'Brand logos are only available for manufacturers');
  }

  const manufacturer = await getManufacturerIdForUser(user.userId);
  await deleteBrandLogo(manufacturer.id, paramId(req.params.logoId));
  res.json({ success: true, message: 'Logo removed' });
});

export const markBrandLogoPrimary = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  if (user.role !== 'MANUFACTURER' && user.role !== 'ADMIN') {
    throw new AppError(403, 'Brand logos are only available for manufacturers');
  }

  const manufacturer = await getManufacturerIdForUser(user.userId);
  const logo = await setPrimaryBrandLogo(manufacturer.id, paramId(req.params.logoId));
  res.json({ success: true, data: logo });
});
