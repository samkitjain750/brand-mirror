import bcrypt from 'bcryptjs';
import { ManufacturerPlan, ManufacturerStatus, Role } from '../../db/enums.js';
import {
  getManufacturerAdminDetail,
  getPlatformDashboardStats,
  getPlatformDownloadsByMonth,
  getTopManufacturersByDownloads,
  listManufacturersForAdmin,
  listRetailersForAdmin,
} from '../../db/adminPlatform.js';
import { writeAuditLog, listRecentAuditLogs } from '../../db/auditLogs.js';
import { withTransaction } from '../../db/client.js';
import { createManufacturer, findManufacturerById, updateManufacturerAdmin } from '../../db/manufacturers.js';
import { createUser, findUserById, updateUserPassword } from '../../db/users.js';
import { AppError } from '../../utils/AppError.js';
import { ensureEmailAvailable } from '../../utils/contactUniqueness.js';
import { formatPhoneForStorage } from '../../utils/phone.js';
import { isUsernameAvailable, normalizeUsernameInput } from '../../utils/username.js';
import type { AuthenticatedRequest } from '../../types/index.js';
import { assertPlatformWrite } from '../../middleware/platformAuth.js';

function auditFromRequest(req: AuthenticatedRequest) {
  return {
    actorUserId: req.user?.userId ?? null,
    actorUsername: req.user?.username ?? null,
    ipAddress: req.ip,
  };
}

export class AdminService {
  async getDashboard() {
    const [stats, recentActivity, downloadsByMonth, topManufacturers] = await Promise.all([
      getPlatformDashboardStats(),
      listRecentAuditLogs(20),
      getPlatformDownloadsByMonth(6),
      getTopManufacturersByDownloads(5),
    ]);

    return {
      stats,
      recentActivity: recentActivity.map((row) => ({
        ...row,
        metadata: row.metadata,
        createdAt: new Date(row.createdAt).toISOString(),
      })),
      downloadsByMonth: downloadsByMonth.map((row) => ({
        month: String(row.month),
        downloads: Number(row.downloads),
      })),
      topManufacturers: topManufacturers.map((row) => ({
        manufacturerId: String(row.manufacturerId),
        companyName: String(row.companyName),
        downloads: Number(row.downloads),
      })),
    };
  }

  async listManufacturers() {
    const rows = await listManufacturersForAdmin();
    return rows.map((row) => ({
      id: row.id,
      userId: row.userId,
      companyName: row.companyName,
      contactName: row.contactName,
      contactEmail: row.contactEmail,
      phone: row.phone,
      status: row.status,
      plan: row.plan,
      maxRetailers: row.maxRetailers,
      maxTemplates: row.maxTemplates,
      username: row.username,
      email: row.userEmail,
      retailerCount: Number(row.retailerCount),
      templateCount: Number(row.templateCount),
      downloadCount: Number(row.downloadCount),
      createdAt: new Date(row.createdAt).toISOString(),
    }));
  }

  async getManufacturer(id: string) {
    const detail = await getManufacturerAdminDetail(id);
    if (!detail) throw new AppError(404, 'Manufacturer not found');
    return {
      id: detail.id,
      userId: detail.userId,
      companyName: detail.companyName,
      contactName: detail.contactName,
      contactEmail: detail.contactEmail,
      phone: detail.phone,
      status: detail.status,
      plan: detail.plan,
      maxRetailers: detail.maxRetailers,
      maxTemplates: detail.maxTemplates,
      username: detail.username,
      email: detail.userEmail,
      logo: detail.logo,
      city: detail.city,
      state: detail.state,
      retailerCount: detail.stats.retailers,
      templateCount: detail.stats.templates,
      downloadCount: detail.stats.downloads,
      createdAt: new Date(detail.createdAt).toISOString(),
      stats: detail.stats,
    };
  }

  async listRetailers(filters: {
    manufacturerId?: string;
    state?: string;
    city?: string;
    status?: string;
  }) {
    const rows = await listRetailersForAdmin(filters);
    return rows.map((row) => ({
      id: row.id,
      storeName: row.storeName,
      retailerName: row.retailerName,
      city: row.city,
      state: row.state,
      status: row.status,
      manufacturerId: row.manufacturerId,
      manufacturerName: row.manufacturerName,
      createdAt: new Date(row.createdAt).toISOString(),
    }));
  }

  async createManufacturer(
    req: AuthenticatedRequest,
    payload: {
      companyName: string;
      contactName?: string;
      contactEmail?: string;
      email?: string;
      phone?: string;
      username: string;
      password: string;
      plan: ManufacturerPlan;
      maxRetailers?: number | null;
      maxTemplates?: number | null;
    },
  ) {
    assertPlatformWrite(req);

    const companyName = payload.companyName.trim();
    const username = normalizeUsernameInput(payload.username);
    if (!companyName) throw new AppError(400, 'Company name is required');
    if (!username) throw new AppError(400, 'Username is required');
    if (!payload.password || payload.password.length < 3) {
      throw new AppError(400, 'Password is required');
    }

    if (!(await isUsernameAvailable(username))) {
      throw new AppError(409, 'Username already taken');
    }

    const email = payload.email?.trim() || payload.contactEmail?.trim() || null;
    if (email) await ensureEmailAvailable(email);

    const phone = payload.phone ? formatPhoneForStorage(payload.phone) : null;
    const passwordHash = await bcrypt.hash(payload.password, 10);

    const manufacturer = await withTransaction(async (conn) => {
      const user = await createUser(
        {
          username,
          email,
          passwordHash,
          role: Role.MANUFACTURER,
        },
        conn,
      );

      return createManufacturer(
        {
          userId: user!.id,
          companyName,
          contactName: payload.contactName?.trim() || null,
          contactEmail: payload.contactEmail?.trim() || email,
          phone,
          status: ManufacturerStatus.ACTIVE,
          plan: payload.plan,
          maxRetailers: payload.maxRetailers ?? null,
          maxTemplates: payload.maxTemplates ?? null,
        },
        conn,
      );
    });

    await writeAuditLog({
      ...auditFromRequest(req),
      action: 'MANUFACTURER_CREATED',
      entityType: 'manufacturer',
      entityId: manufacturer!.id,
      metadata: { companyName, username, plan: payload.plan },
    });

    return this.getManufacturer(manufacturer!.id);
  }

  async updateManufacturer(
    req: AuthenticatedRequest,
    id: string,
    payload: {
      companyName?: string;
      contactName?: string;
      contactEmail?: string;
      phone?: string;
      status?: ManufacturerStatus;
      plan?: ManufacturerPlan;
      maxRetailers?: number | null;
      maxTemplates?: number | null;
    },
  ) {
    assertPlatformWrite(req);

    const existing = await findManufacturerById(id);
    if (!existing) throw new AppError(404, 'Manufacturer not found');

    await updateManufacturerAdmin(id, {
      companyName: payload.companyName?.trim() ?? existing.companyName,
      contactName: payload.contactName !== undefined ? payload.contactName.trim() || null : existing.contactName,
      contactEmail:
        payload.contactEmail !== undefined ? payload.contactEmail.trim() || null : existing.contactEmail,
      phone: payload.phone !== undefined ? formatPhoneForStorage(payload.phone) || null : existing.phone,
      status: payload.status ?? existing.status,
      plan: payload.plan ?? existing.plan,
      maxRetailers: payload.maxRetailers !== undefined ? payload.maxRetailers : existing.maxRetailers,
      maxTemplates: payload.maxTemplates !== undefined ? payload.maxTemplates : existing.maxTemplates,
    });

    await writeAuditLog({
      ...auditFromRequest(req),
      action: payload.status === ManufacturerStatus.SUSPENDED ? 'MANUFACTURER_SUSPENDED' : 'MANUFACTURER_UPDATED',
      entityType: 'manufacturer',
      entityId: id,
      metadata: payload,
    });

    return this.getManufacturer(id);
  }

  async resetManufacturerPassword(req: AuthenticatedRequest, id: string, password: string) {
    assertPlatformWrite(req);

    if (!password || password.length < 3) throw new AppError(400, 'Password is required');

    const manufacturer = await findManufacturerById(id);
    if (!manufacturer) throw new AppError(404, 'Manufacturer not found');

    const user = await findUserById(manufacturer.userId);
    if (!user) throw new AppError(404, 'User account not found');

    const passwordHash = await bcrypt.hash(password, 10);
    await updateUserPassword(user.id, passwordHash);

    await writeAuditLog({
      ...auditFromRequest(req),
      action: 'PASSWORD_RESET',
      entityType: 'manufacturer',
      entityId: id,
      metadata: { username: user.username },
    });

    return { success: true };
  }
}

export const adminService = new AdminService();
