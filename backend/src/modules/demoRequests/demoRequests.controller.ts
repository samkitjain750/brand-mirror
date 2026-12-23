import type { Request, Response } from 'express';
import { asyncHandler } from '../../utils/errorHandler.js';
import { paramId } from '../../utils/params.js';
import { demoRequestsService } from './demoRequests.service.js';
import {
  createDemoRequestSchema,
  updateDemoRequestSchema,
} from './demoRequests.validation.js';
import type { DemoRequestStatus } from '../../db/demoRequests.js';

export const createDemoRequest = asyncHandler(async (req: Request, res: Response) => {
  const body = createDemoRequestSchema.parse(req.body);
  const row = await demoRequestsService.create(body);
  res.status(201).json({
    success: true,
    data: { id: row.id },
  });
});

export const listAdminDemoRequests = asyncHandler(async (req: Request, res: Response) => {
  const status = req.query.status as DemoRequestStatus | undefined;
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  const rows = await demoRequestsService.list({ status, search });
  res.json({ success: true, data: rows });
});

export const getAdminDemoRequest = asyncHandler(async (req: Request, res: Response) => {
  const row = await demoRequestsService.get(paramId(req.params.id));
  res.json({ success: true, data: row });
});

export const getAdminDemoRequestStats = asyncHandler(async (_req: Request, res: Response) => {
  const stats = await demoRequestsService.getStats();
  res.json({ success: true, data: stats });
});

export const updateAdminDemoRequest = asyncHandler(async (req: Request, res: Response) => {
  const body = updateDemoRequestSchema.parse(req.body);
  const row = await demoRequestsService.update(paramId(req.params.id), body);
  res.json({ success: true, data: row });
});
