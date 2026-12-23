import type { Response } from 'express';
import { ManufacturerPlan, ManufacturerStatus } from '../../db/enums.js';
import type { AuthenticatedRequest } from '../../types/index.js';
import { asyncHandler } from '../../utils/errorHandler.js';
import { adminService } from './admin.service.js';
import {
  getAdminLead as getLeadHandler,
  getAdminLeadStats as getLeadStatsHandler,
  listAdminLeads as listLeadsHandler,
} from '../leads/leads.controller.js';
import {
  getAdminDemoRequest as getDemoRequestHandler,
  getAdminDemoRequestStats as getDemoRequestStatsHandler,
  listAdminDemoRequests as listDemoRequestsHandler,
  updateAdminDemoRequest as updateDemoRequestHandler,
} from '../demoRequests/demoRequests.controller.js';

export const getAdminDashboard = asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
  const data = await adminService.getDashboard();
  res.json({ success: true, data });
});

export const listAdminManufacturers = asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
  const data = await adminService.listManufacturers();
  res.json({ success: true, data });
});

export const getAdminManufacturer = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const data = await adminService.getManufacturer(String(req.params.id));
  res.json({ success: true, data });
});

export const createAdminManufacturer = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const data = await adminService.createManufacturer(req, {
    companyName: String(req.body.companyName ?? ''),
    contactName: req.body.contactName,
    contactEmail: req.body.contactEmail,
    email: req.body.email,
    phone: req.body.phone,
    username: String(req.body.username ?? ''),
    password: String(req.body.password ?? ''),
    plan: (req.body.plan as ManufacturerPlan) ?? ManufacturerPlan.STARTER,
    maxRetailers: req.body.maxRetailers ?? null,
    maxTemplates: req.body.maxTemplates ?? null,
  });
  res.status(201).json({ success: true, data });
});

export const updateAdminManufacturer = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const data = await adminService.updateManufacturer(req, String(req.params.id), {
    companyName: req.body.companyName,
    contactName: req.body.contactName,
    contactEmail: req.body.contactEmail,
    phone: req.body.phone,
    status: req.body.status as ManufacturerStatus | undefined,
    plan: req.body.plan as ManufacturerPlan | undefined,
    maxRetailers: req.body.maxRetailers,
    maxTemplates: req.body.maxTemplates,
  });
  res.json({ success: true, data });
});

export const resetAdminManufacturerPassword = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = await adminService.resetManufacturerPassword(
      req,
      String(req.params.id),
      String(req.body.password ?? ''),
    );
    res.json({ success: true, data });
  },
);

export const listAdminRetailers = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const data = await adminService.listRetailers({
    manufacturerId: req.query.manufacturerId as string | undefined,
    state: req.query.state as string | undefined,
    city: req.query.city as string | undefined,
    status: req.query.status as string | undefined,
  });
  res.json({ success: true, data });
});

export const listAdminLeads = listLeadsHandler;
export const getAdminLead = getLeadHandler;
export const getAdminLeadStats = getLeadStatsHandler;

export const listAdminDemoRequests = listDemoRequestsHandler;
export const getAdminDemoRequest = getDemoRequestHandler;
export const getAdminDemoRequestStats = getDemoRequestStatsHandler;
export const updateAdminDemoRequest = updateDemoRequestHandler;
