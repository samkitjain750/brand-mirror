import { AppError } from '../../utils/AppError.js';
import {
  countDemoRequestsByStatus,
  findDemoRequestById,
  getDemoRequestStats,
  insertDemoRequest,
  listDemoRequests,
  updateDemoRequest,
  type DemoRequestStatus,
} from '../../db/demoRequests.js';
import type { CreateDemoRequestBody, UpdateDemoRequestBody } from './demoRequests.validation.js';

export class DemoRequestsService {
  async create(body: CreateDemoRequestBody) {
    const row = await insertDemoRequest({
      companyName: body.companyName,
      contactPerson: body.contactPerson,
      email: body.email,
      phone: body.phone,
      businessType: body.businessType,
      industry: body.industry ?? null,
      retailerCount: body.retailerCount ?? null,
      state: body.state,
      city: body.city,
      message: body.message ?? null,
    });
    if (!row) throw new AppError(500, 'Failed to save demo request');
    return row;
  }

  async list(filters: { status?: DemoRequestStatus; search?: string }) {
    return listDemoRequests(filters);
  }

  async get(id: string) {
    const row = await findDemoRequestById(id);
    if (!row) throw new AppError(404, 'Demo request not found');
    return row;
  }

  async getStats() {
    return getDemoRequestStats();
  }

  async getNewCount() {
    return countDemoRequestsByStatus('new');
  }

  async update(id: string, body: UpdateDemoRequestBody) {
    await this.get(id);
    const demoScheduledAt =
      body.demoScheduledAt === undefined
        ? undefined
        : body.demoScheduledAt
          ? new Date(body.demoScheduledAt)
          : null;
    const row = await updateDemoRequest(id, {
      status: body.status,
      notes: body.notes,
      assignedTo: body.assignedTo,
      demoScheduledAt,
    });
    if (!row) throw new AppError(500, 'Failed to update demo request');
    return row;
  }
}

export const demoRequestsService = new DemoRequestsService();
