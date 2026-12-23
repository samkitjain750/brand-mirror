import { Response } from 'express';
import { asyncHandler } from '../../utils/errorHandler.js';
import { AuthenticatedRequest } from '../../types/index.js';
import { profileService } from './profile.service.js';
import { analyticsQuerySchema, updateProfileSchema } from './profile.validation.js';

export const getProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const profile = await profileService.getProfile(req.user!);
  res.json({ success: true, data: profile });
});

export const updateProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const data = updateProfileSchema.parse(req.body);
  const profile = await profileService.updateProfile(req.user!, data);
  res.json({ success: true, data: profile });
});

export const getDashboardStats = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const stats = await profileService.getDashboardStats(req.user!);
  res.json({ success: true, data: stats });
});

export const getManufacturerAnalytics = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const query = analyticsQuerySchema.parse(req.query);
  const data = await profileService.getManufacturerAnalytics(req.user!, query);
  res.json({ success: true, data });
});

export const getAnalyticsRetailersList = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const query = analyticsQuerySchema.parse(req.query);
  const data = await profileService.getAnalyticsRetailersList(req.user!, query);
  res.json({ success: true, data });
});

export const getAnalyticsCampaignsList = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const query = analyticsQuerySchema.parse(req.query);
  const data = await profileService.getAnalyticsCampaignsList(req.user!, query);
  res.json({ success: true, data });
});

export const getAnalyticsCampaignPerformanceList = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const query = analyticsQuerySchema.parse(req.query);
  const data = await profileService.getAnalyticsCampaignPerformanceList(req.user!, query);
  res.json({ success: true, data });
});
