import { v4 as uuidv4 } from 'uuid';
import type { RowDataPacket } from 'mysql2/promise';
import { execute, query, queryOne } from './client.js';

export type DemoRequestStatus = 'new' | 'contacted' | 'demo_scheduled' | 'converted' | 'closed';

export interface DemoRequestRow extends RowDataPacket {
  id: string;
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  businessType: string;
  industry: string | null;
  retailerCount: string | null;
  state: string;
  city: string;
  message: string | null;
  status: DemoRequestStatus;
  notes: string | null;
  assignedTo: string | null;
  demoScheduledAt: Date | null;
  contactedAt: Date | null;
  convertedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export type CreateDemoRequestInput = {
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  businessType: string;
  industry?: string | null;
  retailerCount?: string | null;
  state: string;
  city: string;
  message?: string | null;
};

export type UpdateDemoRequestInput = {
  status?: DemoRequestStatus;
  notes?: string | null;
  assignedTo?: string | null;
  demoScheduledAt?: Date | null;
};

export async function insertDemoRequest(data: CreateDemoRequestInput) {
  const id = uuidv4();
  await execute(
    `INSERT INTO demo_requests (
       id, companyName, contactPerson, email, phone, businessType, industry,
       retailerCount, state, city, message, status, createdAt, updatedAt
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))`,
    [
      id,
      data.companyName,
      data.contactPerson,
      data.email,
      data.phone,
      data.businessType,
      data.industry ?? null,
      data.retailerCount ?? null,
      data.state,
      data.city,
      data.message ?? null,
    ],
  );
  return findDemoRequestById(id);
}

export async function findDemoRequestById(id: string) {
  return queryOne<DemoRequestRow>(`SELECT * FROM demo_requests WHERE id = ?`, [id]);
}

export async function listDemoRequests(filters: { status?: DemoRequestStatus; search?: string }) {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.status) {
    conditions.push('status = ?');
    params.push(filters.status);
  }

  if (filters.search?.trim()) {
    const term = `%${filters.search.trim()}%`;
    conditions.push(
      '(companyName LIKE ? OR contactPerson LIKE ? OR email LIKE ? OR phone LIKE ?)',
    );
    params.push(term, term, term, term);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  return query<DemoRequestRow>(
    `SELECT * FROM demo_requests ${where} ORDER BY createdAt DESC LIMIT 500`,
    params,
  );
}

export async function countDemoRequestsByStatus(status: DemoRequestStatus) {
  const row = await queryOne<RowDataPacket & { count: number }>(
    `SELECT COUNT(*) AS count FROM demo_requests WHERE status = ?`,
    [status],
  );
  return row?.count ?? 0;
}

export async function getDemoRequestStats() {
  const rows = await query<RowDataPacket & { status: DemoRequestStatus; count: number }>(
    `SELECT status, COUNT(*) AS count FROM demo_requests GROUP BY status`,
  );
  const stats = {
    new: 0,
    contacted: 0,
    demo_scheduled: 0,
    converted: 0,
    closed: 0,
    total: 0,
  };
  for (const row of rows) {
    stats[row.status] = row.count;
    stats.total += row.count;
  }
  return stats;
}

export async function updateDemoRequest(id: string, data: UpdateDemoRequestInput) {
  const sets: string[] = [];
  const params: unknown[] = [];

  if (data.status !== undefined) {
    sets.push('status = ?');
    params.push(data.status);
    if (data.status === 'contacted') {
      sets.push('contactedAt = COALESCE(contactedAt, CURRENT_TIMESTAMP(3))');
    }
    if (data.status === 'demo_scheduled') {
      sets.push('contactedAt = COALESCE(contactedAt, CURRENT_TIMESTAMP(3))');
      sets.push('demoScheduledAt = COALESCE(demoScheduledAt, CURRENT_TIMESTAMP(3))');
    }
    if (data.status === 'converted') {
      sets.push('contactedAt = COALESCE(contactedAt, CURRENT_TIMESTAMP(3))');
      sets.push('convertedAt = COALESCE(convertedAt, CURRENT_TIMESTAMP(3))');
    }
  }

  if (data.notes !== undefined) {
    sets.push('notes = ?');
    params.push(data.notes);
  }

  if (data.assignedTo !== undefined) {
    sets.push('assignedTo = ?');
    params.push(data.assignedTo);
  }

  if (data.demoScheduledAt !== undefined) {
    sets.push('demoScheduledAt = ?');
    params.push(data.demoScheduledAt);
    if (data.demoScheduledAt) {
      sets.push('status = ?');
      params.push('demo_scheduled');
      sets.push('contactedAt = COALESCE(contactedAt, CURRENT_TIMESTAMP(3))');
    }
  }

  if (!sets.length) return findDemoRequestById(id);

  sets.push('updatedAt = CURRENT_TIMESTAMP(3)');
  params.push(id);
  await execute(`UPDATE demo_requests SET ${sets.join(', ')} WHERE id = ?`, params);
  return findDemoRequestById(id);
}
