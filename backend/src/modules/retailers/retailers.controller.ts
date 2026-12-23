import { Response } from 'express';
import { asyncHandler } from '../../utils/errorHandler.js';
import { AuthenticatedRequest } from '../../types/index.js';
import { paramId } from '../../utils/params.js';
import { retailersService } from './retailers.service.js';
import {
  assignRetailerGroupsSchema,
  createRetailerGroupSchema,
  createRetailerSchema,
  retailerEmailAvailabilitySchema,
  retailerListQuerySchema,
  retailerPhoneAvailabilitySchema,
  retailerUsernameAvailabilitySchema,
  updateRetailerGroupSchema,
  updateRetailerSchema,
} from './retailers.validation.js';

export const getRetailers = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const query = retailerListQuerySchema.parse(req.query);
  const data = await retailersService.findAll(req.user!, query);
  res.json({ success: true, data });
});

export const createRetailer = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const data = createRetailerSchema.parse(req.body);
  const retailer = await retailersService.create(req.user!, data);
  res.status(201).json({ success: true, data: retailer });
});

export const getRetailerGroups = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const groups = await retailersService.findGroups(req.user!);
  res.json({ success: true, data: groups });
});

export const getRetailerUsernameAvailability = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { username } = retailerUsernameAvailabilitySchema.parse(req.query);
  const data = await retailersService.checkUsernameAvailability(username);
  res.json({ success: true, data });
});

export const getRetailerEmailAvailability = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { email, excludeUserId } = retailerEmailAvailabilitySchema.parse(req.query);
  const data = await retailersService.checkEmailAvailability(email, excludeUserId);
  res.json({ success: true, data });
});

export const getRetailerPhoneAvailability = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { phone, excludeRetailerId } = retailerPhoneAvailabilitySchema.parse(req.query);
  const data = await retailersService.checkPhoneAvailability(phone, excludeRetailerId);
  res.json({ success: true, data });
});

export const getRetailerAnalytics = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const data = await retailersService.getRetailerAnalytics(req.user!, paramId(req.params.id));
  res.json({ success: true, data });
});

export const createRetailerGroup = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const data = createRetailerGroupSchema.parse(req.body);
  const group = await retailersService.createGroup(req.user!, data);
  res.status(201).json({ success: true, data: group });
});

export const updateRetailerGroup = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const data = updateRetailerGroupSchema.parse(req.body);
  const group = await retailersService.updateGroup(req.user!, paramId(req.params.groupId), data);
  res.json({ success: true, data: group });
});

export const deleteRetailerGroup = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  await retailersService.deleteGroup(req.user!, paramId(req.params.groupId));
  res.json({ success: true, message: 'Group deleted' });
});

export const updateRetailer = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const data = updateRetailerSchema.parse(req.body);
  const retailer = await retailersService.update(req.user!, paramId(req.params.id), data);
  res.json({ success: true, data: retailer });
});

export const deleteRetailer = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  await retailersService.delete(req.user!, paramId(req.params.id));
  res.json({ success: true, message: 'Retailer deleted' });
});

export const assignRetailerGroups = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const data = assignRetailerGroupsSchema.parse(req.body);
  const retailer = await retailersService.assignRetailerGroups(req.user!, paramId(req.params.id), data.groupIds);
  res.json({ success: true, data: retailer });
});

export const resetRetailerPassword = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const data = await retailersService.resetRetailerPassword(req.user!, paramId(req.params.id));
  res.json({ success: true, data });
});
