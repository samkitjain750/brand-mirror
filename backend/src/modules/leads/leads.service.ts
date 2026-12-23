import {
  countExhibitionLeadsByTier,
  findExhibitionLeadById,
  insertExhibitionLead,
  listExhibitionLeads,
  markExhibitionLeadWhatsAppSent,
  type CreateExhibitionLeadInput,
} from '../../db/exhibitionLeads.js';
import { AppError } from '../../utils/AppError.js';
import { scoreExhibitionLead, type LeadTier } from './leadScoring.js';
import type { CreateExhibitionLeadBody } from './leads.validation.js';

function normalizeOptional(value?: string | null) {
  const trimmed = value?.trim();
  return trimmed || null;
}

function toLeadInput(body: CreateExhibitionLeadBody): CreateExhibitionLeadInput {
  const scoring = scoreExhibitionLead(body);
  return {
    firstName: normalizeOptional(body.firstName),
    lastName: normalizeOptional(body.lastName),
    designation: normalizeOptional(body.designation),
    companyName: body.companyName.trim(),
    mobileNumber: normalizeOptional(body.mobileNumber),
    whatsappNumber: normalizeOptional(body.whatsappNumber),
    email: normalizeOptional(body.email),
    website: normalizeOptional(body.website),
    instagramHandle: normalizeOptional(body.instagramHandle),
    address: normalizeOptional(body.address),
    city: normalizeOptional(body.city),
    state: normalizeOptional(body.state),
    country: normalizeOptional(body.country),
    businessType: normalizeOptional(body.businessType),
    productCategory: normalizeOptional(body.productCategory),
    retailerNetworkSize: normalizeOptional(body.retailerNetworkSize),
    multiCityDealers: body.multiCityDealers ?? null,
    statesServed: normalizeOptional(body.statesServed),
    marketingCreativesFrequency: normalizeOptional(body.marketingCreativesFrequency),
    wantsPersonalizedCreatives: body.wantsPersonalizedCreatives ?? null,
    sendsFestivalCreatives: body.sendsFestivalCreatives ?? null,
    hasMarketingTeam: body.hasMarketingTeam ?? null,
    marketingTeamSize: normalizeOptional(body.marketingTeamSize),
    wantsDemo: body.wantsDemo ?? null,
    immediateRequirement: body.immediateRequirement ?? null,
    rawOcrText: normalizeOptional(body.rawOcrText),
    score: scoring.score,
    tier: scoring.tier,
  };
}

export class LeadsService {
  async createExhibitionLead(body: CreateExhibitionLeadBody) {
    const lead = await insertExhibitionLead(toLeadInput(body));
    if (!lead) throw new AppError(500, 'Failed to save lead');
    return lead;
  }

  async listLeads(filters?: { tier?: LeadTier; search?: string }) {
    return listExhibitionLeads(filters);
  }

  async getLead(id: string) {
    const lead = await findExhibitionLeadById(id);
    if (!lead) throw new AppError(404, 'Lead not found');
    return lead;
  }

  async markWhatsAppSent(id: string) {
    const lead = await findExhibitionLeadById(id);
    if (!lead) throw new AppError(404, 'Lead not found');
    await markExhibitionLeadWhatsAppSent(id);
    return findExhibitionLeadById(id);
  }

  async getLeadStats() {
    return countExhibitionLeadsByTier();
  }
}

export const leadsService = new LeadsService();
