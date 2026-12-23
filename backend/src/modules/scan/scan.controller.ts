import type { Request, Response } from 'express';
import { AppError } from '../../utils/AppError.js';
import { asyncHandler } from '../../utils/errorHandler.js';
import {
  extractContactFromImageBuffer,
  mergeBothSides,
  toScanResponse,
} from './cardOcr.js';
import { onboardRetailerFromScan } from './onboardRetailer.service.js';
import { onboardRetailerSchema } from './onboardRetailer.validation.js';
import { guestOutreachCardSchema } from './guestOutreach.validation.js';
import { getGuestOutreachCardPreview, getOutreachCardPreview } from './outreachCard.service.js';
import { paramId } from '../../utils/params.js';

export const extractCard = asyncHandler(async (req: Request, res: Response) => {
  const mode = String(req.body?.mode ?? 'single');

  if (mode === 'both') {
    const files = req.files as Record<string, Express.Multer.File[]> | undefined;
    const front = files?.frontFile?.[0];
    const back = files?.backFile?.[0];
    if (!front || !back) {
      throw new AppError(400, 'Both frontFile and backFile are required for two-sided cards');
    }

    const [frontInfo, backInfo] = await Promise.all([
      extractContactFromImageBuffer(front.buffer, front.originalname),
      extractContactFromImageBuffer(back.buffer, back.originalname),
    ]);
    const merged = mergeBothSides(frontInfo, backInfo);
    res.json({ success: true, data: toScanResponse(merged) });
    return;
  }

  const file = req.file ?? (req.files as Record<string, Express.Multer.File[]> | undefined)?.file?.[0];
  if (!file) {
    throw new AppError(400, 'No image uploaded');
  }

  const info = await extractContactFromImageBuffer(file.buffer, file.originalname);
  res.json({ success: true, data: toScanResponse(info) });
});

export const onboardRetailer = asyncHandler(async (req: Request, res: Response) => {
  const body = onboardRetailerSchema.parse(req.body);
  const logoFile =
    req.file ??
    (req.files as Record<string, Express.Multer.File[]> | undefined)?.logo?.[0];

  const data = await onboardRetailerFromScan(body, logoFile);
  res.status(201).json({ success: true, data });
});

export const outreachCardPreview = asyncHandler(async (req: Request, res: Response) => {
  const data = await getOutreachCardPreview(paramId(req.params.retailerId));
  res.json({ success: true, data });
});

export const guestOutreachCardPreview = asyncHandler(async (req: Request, res: Response) => {
  const body = guestOutreachCardSchema.parse(req.body);
  const data = await getGuestOutreachCardPreview(body);
  res.json({ success: true, data });
});
