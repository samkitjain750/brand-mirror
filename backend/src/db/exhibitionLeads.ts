import { v4 as uuidv4 } from 'uuid';
import type { RowDataPacket } from 'mysql2/promise';
import { execute, query, queryOne } from './client.js';
import type { LeadTier } from '../modules/leads/leadScoring.js';

export interface ExhibitionLeadRow extends RowDataPacket {
  id: string;
  firstName: string | null;
  lastName: string | null;
  designation: string | null;
  companyName: string;
  mobileNumber: string | null;
  whatsappNumber: string | null;
  email: string | null;
  website: string | null;
  instagramHandle: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  businessType: string | null;
  productCategory: string | null;
  retailerNetworkSize: string | null;
  multiCityDealers: 'Yes' | 'No' | null;
  statesServed: string | null;
  marketingCreativesFrequency: string | null;
  wantsPersonalizedCreatives: 'Yes' | 'No' | 'Maybe' | null;
  sendsFestivalCreatives: 'Yes' | 'No' | null;
  hasMarketingTeam: 'Yes' | 'No' | null;
  marketingTeamSize: string | null;
  wantsDemo: 'Yes' | 'No' | null;
  immediateRequirement: 'Yes' | 'No' | null;
  score: number;
  tier: LeadTier;
  whatsappSentAt: Date | null;
  source: string;
  rawOcrText: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type CreateExhibitionLeadInput = {
  firstName?: string | null;
  lastName?: string | null;
  designation?: string | null;
  companyName: string;
  mobileNumber?: string | null;
  whatsappNumber?: string | null;
  email?: string | null;
  website?: string | null;
  instagramHandle?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  businessType?: string | null;
  productCategory?: string | null;
  retailerNetworkSize?: string | null;
  multiCityDealers?: 'Yes' | 'No' | null;
  statesServed?: string | null;
  marketingCreativesFrequency?: string | null;
  wantsPersonalizedCreatives?: 'Yes' | 'No' | 'Maybe' | null;
  sendsFestivalCreatives?: 'Yes' | 'No' | null;
  hasMarketingTeam?: 'Yes' | 'No' | null;
  marketingTeamSize?: string | null;
  wantsDemo?: 'Yes' | 'No' | null;
  immediateRequirement?: 'Yes' | 'No' | null;
  score: number;
  tier: LeadTier;
  rawOcrText?: string | null;
};

export async function insertExhibitionLead(data: CreateExhibitionLeadInput) {
  const id = uuidv4();
  await execute(
    `INSERT INTO exhibition_leads (
       id, firstName, lastName, designation, companyName, mobileNumber, whatsappNumber,
       email, website, instagramHandle, address, city, state, country,
       businessType, productCategory, retailerNetworkSize, multiCityDealers, statesServed,
       marketingCreativesFrequency, wantsPersonalizedCreatives, sendsFestivalCreatives,
       hasMarketingTeam, marketingTeamSize, wantsDemo, immediateRequirement,
       score, tier, rawOcrText, createdAt, updatedAt
     ) VALUES (
       ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)
     )`,
    [
      id,
      data.firstName ?? null,
      data.lastName ?? null,
      data.designation ?? null,
      data.companyName,
      data.mobileNumber ?? null,
      data.whatsappNumber ?? null,
      data.email ?? null,
      data.website ?? null,
      data.instagramHandle ?? null,
      data.address ?? null,
      data.city ?? null,
      data.state ?? null,
      data.country ?? null,
      data.businessType ?? null,
      data.productCategory ?? null,
      data.retailerNetworkSize ?? null,
      data.multiCityDealers ?? null,
      data.statesServed ?? null,
      data.marketingCreativesFrequency ?? null,
      data.wantsPersonalizedCreatives ?? null,
      data.sendsFestivalCreatives ?? null,
      data.hasMarketingTeam ?? null,
      data.marketingTeamSize ?? null,
      data.wantsDemo ?? null,
      data.immediateRequirement ?? null,
      data.score,
      data.tier,
      data.rawOcrText ?? null,
    ],
  );
  return findExhibitionLeadById(id);
}

export async function findExhibitionLeadById(id: string) {
  return queryOne<ExhibitionLeadRow>(`SELECT * FROM exhibition_leads WHERE id = ?`, [id]);
}

export async function listExhibitionLeads(filters?: {
  tier?: LeadTier;
  search?: string;
  limit?: number;
}) {
  const limit = Math.min(filters?.limit ?? 200, 500);
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (filters?.tier) {
    clauses.push('tier = ?');
    params.push(filters.tier);
  }

  if (filters?.search?.trim()) {
    const q = `%${filters.search.trim()}%`;
    clauses.push(
      '(companyName LIKE ? OR firstName LIKE ? OR lastName LIKE ? OR email LIKE ? OR mobileNumber LIKE ? OR city LIKE ?)',
    );
    params.push(q, q, q, q, q, q);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  params.push(limit);

  return query<ExhibitionLeadRow>(
    `SELECT * FROM exhibition_leads ${where} ORDER BY createdAt DESC LIMIT ?`,
    params,
  );
}

export async function markExhibitionLeadWhatsAppSent(id: string) {
  await execute(
    `UPDATE exhibition_leads SET whatsappSentAt = CURRENT_TIMESTAMP(3), updatedAt = CURRENT_TIMESTAMP(3) WHERE id = ?`,
    [id],
  );
}

export async function countExhibitionLeadsByTier() {
  const rows = await query<RowDataPacket & { tier: LeadTier; count: number }>(
    `SELECT tier, COUNT(*) AS count FROM exhibition_leads GROUP BY tier`,
  );
  const counts = { hot: 0, warm: 0, cold: 0, total: 0 };
  for (const row of rows) {
    counts[row.tier] = Number(row.count);
    counts.total += Number(row.count);
  }
  return counts;
}
