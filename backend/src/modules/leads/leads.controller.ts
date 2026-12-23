import type { Request, Response } from 'express';
import { asyncHandler } from '../../utils/errorHandler.js';
import { paramId } from '../../utils/params.js';
import { leadsService } from './leads.service.js';
import { createExhibitionLeadSchema } from './leads.validation.js';
import type { LeadTier } from './leadScoring.js';

export const createExhibitionLead = asyncHandler(async (req: Request, res: Response) => {
  const body = createExhibitionLeadSchema.parse(req.body);
  const lead = await leadsService.createExhibitionLead(body);
  res.status(201).json({
    success: true,
    data: {
      id: lead.id,
      score: lead.score,
      tier: lead.tier,
    },
  });
});

export const markLeadWhatsAppSent = asyncHandler(async (req: Request, res: Response) => {
  const lead = await leadsService.markWhatsAppSent(paramId(req.params.id));
  res.json({ success: true, data: lead });
});

export const listAdminLeads = asyncHandler(async (req: Request, res: Response) => {
  const tier = req.query.tier as LeadTier | undefined;
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  const leads = await leadsService.listLeads({ tier, search });
  res.json({ success: true, data: leads });
});

export const getAdminLead = asyncHandler(async (req: Request, res: Response) => {
  const lead = await leadsService.getLead(paramId(req.params.id));
  res.json({ success: true, data: lead });
});

export const getAdminLeadStats = asyncHandler(async (_req: Request, res: Response) => {
  const stats = await leadsService.getLeadStats();
  res.json({ success: true, data: stats });
});
