import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { Role, type RetailerStatus } from '../../db/enums.js';
import { aggregateSharesForRetailer, monthlyStatsForRetailer, retailerStatsByIds } from '../../db/assetShares.js';
import { withTransaction } from '../../db/client.js';
import {
  createGroup,
  deleteGroup,
  findGroupForManufacturer,
  getGroupWithMembers,
  listGroupsForManufacturer,
  replaceGroupMembers,
  replaceRetailerGroups,
  updateGroupRecord,
  listGroupsByIds,
} from '../../db/groups.js';
import { findManufacturerByUserId } from '../../db/manufacturers.js';
import {
  createRetailer,
  findRetailerForManufacturer,
  findRetailerWithManufacturerByUserId,
  listRetailersForManufacturer,
  listRetailersForManufacturerPaginated,
  updateRetailer,
} from '../../db/retailers.js';
import {
  createUser,
  deleteUser,
  findUserById,
  updateUserEmail,
  updateUserPassword,
} from '../../db/users.js';
import { clearEmailVerificationForUser } from '../../db/userSecurity.js';
import { AppError } from '../../utils/AppError.js';
import { ensureEmailAvailable, ensurePhoneAvailable, isEmailAvailable, isPhoneAvailable } from '../../utils/contactUniqueness.js';
import { formatPhoneForStorage } from '../../utils/phone.js';
import { normalizeAddressFields } from '../../utils/address.js';
import type { RetailerListFilters } from '../../db/retailers.js';
import { JwtPayload } from '../../types/index.js';
import type { StructuredAddressInput } from '../profile/address.validation.js';
import { isUsernameAvailable, normalizeUsernameInput } from '../../utils/username.js';

export class RetailersService {
  private async getManufacturerId(user: JwtPayload): Promise<string> {
    const manufacturer = await findManufacturerByUserId(user.userId);
    if (!manufacturer) {
      throw new AppError(404, 'Manufacturer profile not found');
    }
    return manufacturer.id;
  }

  private async attachStatsToRetailers(
    retailers: Awaited<ReturnType<typeof listRetailersForManufacturer>>,
  ) {
    const statsRows = await retailerStatsByIds(retailers.map((r) => r.id));
    const statsByRetailerId = new Map(statsRows.map((row) => [String(row.retailerId), row]));

    const toNum = (v: unknown) => {
      if (typeof v === 'number') return v;
      if (typeof v === 'bigint') return Number(v);
      if (typeof v === 'string') return Number(v) || 0;
      return 0;
    };

    return retailers.map((r) => {
      const s = statsByRetailerId.get(r.id);
      return {
        ...r,
        downloads: toNum(s?.downloads),
        shares: toNum(s?.shares),
        templatesShared: toNum(s?.templatesShared),
        lastActivityAt: s?.lastActivityAt ? new Date(String(s.lastActivityAt)).toISOString() : null,
      };
    });
  }

  async findAll(user: JwtPayload, filters: RetailerListFilters & { all?: boolean } = {}) {
    const manufacturerId = await this.getManufacturerId(user);

    if (filters.all) {
      const retailers = await listRetailersForManufacturer(manufacturerId);
      return this.attachStatsToRetailers(retailers);
    }

    const { all: _omit, ...listFilters } = filters;
    const page = await listRetailersForManufacturerPaginated(manufacturerId, listFilters);
    const items = await this.attachStatsToRetailers(page.items);
    return { ...page, items };
  }

  async checkUsernameAvailability(username: string) {
    const available = await isUsernameAvailable(username);
    return { available };
  }

  async checkEmailAvailability(email: string, excludeUserId?: string) {
    const available = await isEmailAvailable(email, excludeUserId);
    return { available };
  }

  async checkPhoneAvailability(phone: string, excludeRetailerId?: string) {
    const available = await isPhoneAvailable(phone, { retailerId: excludeRetailerId });
    return { available };
  }

  async findGroups(user: JwtPayload) {
    const manufacturerId = await this.getManufacturerId(user);
    return listGroupsForManufacturer(manufacturerId);
  }

  async create(
    user: JwtPayload,
    data: {
      storeName: string;
      retailerName?: string;
      username: string;
      password: string;
      email?: string;
      phone?: string;
    } & StructuredAddressInput,
  ) {
    const manufacturerId = await this.getManufacturerId(user);
    const username = normalizeUsernameInput(data.username);
    if (!(await isUsernameAvailable(username))) {
      throw new AppError(409, 'Username already taken');
    }

    const normalizedEmail = data.email?.trim() ? data.email.trim().toLowerCase() : null;
    await ensureEmailAvailable(normalizedEmail);
    const phone = formatPhoneForStorage(data.phone);
    await ensurePhoneAvailable(phone);

    const passwordHash = await bcrypt.hash(data.password, 12);

    const retailer = await withTransaction(async (conn) => {
      const newUser = await createUser(
        { username, email: normalizedEmail, passwordHash, role: Role.RETAILER },
        conn,
      );
      if (!newUser) throw new AppError(500, 'Failed to create user');
      return createRetailer(
        {
          userId: newUser.id,
          manufacturerId,
          storeName: data.storeName,
          retailerName: data.retailerName,
          phone,
          ...normalizeAddressFields(data),
        },
        conn,
      );
    });

    if (!retailer) throw new AppError(500, 'Failed to create retailer');

    const listed = await listRetailersForManufacturer(manufacturerId);
    return listed.find((r) => r.id === retailer.id) ?? retailer;
  }

  async update(
    user: JwtPayload,
    id: string,
    data: {
      storeName?: string;
      retailerName?: string;
      email?: string;
      phone?: string;
      status?: string;
    } & StructuredAddressInput,
  ) {
    const manufacturerId = await this.getManufacturerId(user);
    const retailer = await findRetailerForManufacturer(manufacturerId, id);
    if (!retailer) throw new AppError(404, 'Retailer not found');

    if (data.email !== undefined) {
      const normalizedEmail = data.email.trim().toLowerCase();
      if (normalizedEmail) {
        await ensureEmailAvailable(normalizedEmail, retailer.userId);
        await updateUserEmail(retailer.userId, normalizedEmail);
        await clearEmailVerificationForUser(retailer.userId);
      } else {
        await updateUserEmail(retailer.userId, null);
        await clearEmailVerificationForUser(retailer.userId);
      }
    }

    const {
      email: _email,
      phone: phoneInput,
      storeName,
      retailerName,
      status,
      address,
      addressLine1,
      city,
      state,
      pincode,
    } = data;
    const phone =
      phoneInput !== undefined ? formatPhoneForStorage(phoneInput) : undefined;
    if (phoneInput !== undefined) {
      await ensurePhoneAvailable(phone, { retailerId: id });
    }

    const hasAddressInput =
      address !== undefined ||
      addressLine1 !== undefined ||
      city !== undefined ||
      state !== undefined ||
      pincode !== undefined;

    await updateRetailer(id, {
      ...(storeName !== undefined ? { storeName } : {}),
      ...(retailerName !== undefined ? { retailerName } : {}),
      ...(status !== undefined ? { status: status as RetailerStatus } : {}),
      ...(phoneInput !== undefined ? { phone } : {}),
      ...(hasAddressInput
        ? normalizeAddressFields({
            addressLine1: addressLine1 ?? address ?? retailer.addressLine1 ?? retailer.address,
            city: city ?? retailer.city,
            state: state ?? retailer.state,
            pincode: pincode ?? retailer.pincode,
          })
        : {}),
    });

    const listed = await listRetailersForManufacturer(manufacturerId);
    return listed.find((r) => r.id === id);
  }

  async createGroup(
    user: JwtPayload,
    data: { name: string; color?: string; retailerIds?: string[] },
  ) {
    const manufacturerId = await this.getManufacturerId(user);
    const retailerIds = data.retailerIds ?? [];

    return withTransaction(async (conn) => {
      const group = await createGroup(
        { manufacturerId, name: data.name, color: data.color },
        conn,
      );
      if (!group) throw new AppError(500, 'Failed to create group');

      if (retailerIds.length) {
        const validIds = (
          await Promise.all(
            retailerIds.map((rid) => findRetailerForManufacturer(manufacturerId, rid)),
          )
        )
          .filter(Boolean)
          .map((r) => r!.id);
        await replaceGroupMembers(group.id, validIds, conn);
      }

      return getGroupWithMembers(group.id, conn);
    });
  }

  async updateGroup(
    user: JwtPayload,
    groupId: string,
    data: { name?: string; color?: string; retailerIds?: string[] },
  ) {
    const manufacturerId = await this.getManufacturerId(user);
    const group = await findGroupForManufacturer(manufacturerId, groupId);
    if (!group) throw new AppError(404, 'Group not found');

    return withTransaction(async (conn) => {
      await updateGroupRecord(
        groupId,
        { name: data.name ?? group.name, color: data.color ?? group.color ?? null },
        conn,
      );

      if (data.retailerIds) {
        const validIds = (
          await Promise.all(
            data.retailerIds.map((rid) => findRetailerForManufacturer(manufacturerId, rid)),
          )
        )
          .filter(Boolean)
          .map((r) => r!.id);
        await replaceGroupMembers(groupId, validIds, conn);
      }

      return getGroupWithMembers(groupId, conn);
    });
  }

  async deleteGroup(user: JwtPayload, groupId: string) {
    const manufacturerId = await this.getManufacturerId(user);
    const group = await findGroupForManufacturer(manufacturerId, groupId);
    if (!group) throw new AppError(404, 'Group not found');
    await deleteGroup(groupId);
  }

  async assignRetailerGroups(user: JwtPayload, retailerId: string, groupIds: string[]) {
    const manufacturerId = await this.getManufacturerId(user);
    const retailer = await findRetailerForManufacturer(manufacturerId, retailerId);
    if (!retailer) throw new AppError(404, 'Retailer not found');

    const groups = groupIds.length ? await listGroupsByIds(manufacturerId, groupIds) : [];

    await withTransaction(async (conn) => {
      await replaceRetailerGroups(retailerId, groups.map((g) => g.id), conn);
    });

    const listed = await listRetailersForManufacturer(manufacturerId);
    return listed.find((r) => r.id === retailerId);
  }

  async getRetailerAnalytics(user: JwtPayload, retailerId: string) {
    const manufacturerId = await this.getManufacturerId(user);
    const retailer = await findRetailerForManufacturer(manufacturerId, retailerId);
    if (!retailer) throw new AppError(404, 'Retailer not found');

    const retailerUser = await findUserById(retailer.userId);

    const summary = await aggregateSharesForRetailer(retailerId);
    const monthlyRows = await monthlyStatsForRetailer(retailerId);

    const toNum = (v: unknown) => {
      if (typeof v === 'number') return v;
      if (typeof v === 'bigint') return Number(v);
      if (typeof v === 'string') return Number(v) || 0;
      return 0;
    };

    const monthly = monthlyRows
      .map((r) => ({
        month: String(r.month),
        downloads: toNum(r.downloads),
        shares: toNum(r.shares),
      }))
      .reverse();

    const totalDownloads = toNum(summary?.downloads);
    const totalShares = toNum(summary?.shares);
    const conversion = totalDownloads > 0 ? Math.round((totalShares / totalDownloads) * 100) : 0;
    const engagementScore = Math.min(
      100,
      Math.round(
        (totalDownloads * 0.45 + totalShares * 0.55) / Math.max(1, toNum(summary?.count)),
      ),
    );

    return {
      retailer: {
        ...retailer,
        user: retailerUser
          ? { id: retailerUser.id, username: retailerUser.username, email: retailerUser.email }
          : undefined,
      },
      totals: { downloads: totalDownloads, shares: totalShares, conversion, engagementScore },
      monthly,
    };
  }

  async delete(user: JwtPayload, id: string) {
    const manufacturerId = await this.getManufacturerId(user);
    const retailer = await findRetailerForManufacturer(manufacturerId, id);
    if (!retailer) throw new AppError(404, 'Retailer not found');
    await deleteUser(retailer.userId);
  }

  async resetRetailerPassword(user: JwtPayload, retailerId: string) {
    const manufacturerId = await this.getManufacturerId(user);
    const retailer = await findRetailerForManufacturer(manufacturerId, retailerId);
    if (!retailer) throw new AppError(404, 'Retailer not found');

    const retailerUser = await findUserById(retailer.userId);

    const nextPassword = crypto.randomBytes(5).toString('base64url');
    const password = (nextPassword + '1A').slice(0, 10);
    const passwordHash = await bcrypt.hash(password, 12);

    await updateUserPassword(retailer.userId, passwordHash);

    return {
      retailer: {
        id: retailer.id,
        storeName: retailer.storeName,
        phone: retailer.phone,
        username: retailerUser?.username,
      },
      password,
    };
  }
}

export const retailersService = new RetailersService();
