import { Role, PLATFORM_ROLES } from '../../db/enums.js';
import {
  campaignTable,
  distinctEngagedRetailers,
  findRecentActivityForManufacturer,
  heatmap as fetchHeatmap,
  timelineByDay,
  topCampaigns,
  topRetailers,
} from '../../db/analytics.js';
import {
  countAllTimeEventsForManufacturer,
  countEventsForManufacturerInRange,
} from '../../db/assetActivityEvents.js';
import { retailerStatsByIds } from '../../db/assetShares.js';
import { findManufacturerByUserId, updateManufacturer } from '../../db/manufacturers.js';
import { getUserProfile } from '../../db/profile.js';
import { findRetailerByUserId, updateRetailer } from '../../db/retailers.js';
import { countTemplates, listTemplatesCreatedInRange, listTemplatesForRetailer } from '../../db/templates.js';
import { countRetailers } from '../../db/retailers.js';
import { updateUserEmail } from '../../db/users.js';
import { ensureEmailAvailable, ensurePhoneAvailable } from '../../utils/contactUniqueness.js';
import { formatPhoneForStorage } from '../../utils/phone.js';
import { query as dbQuery } from '../../db/client.js';
import { normalizeAddressFields, type StructuredAddress } from '../../utils/address.js';
import { AppError } from '../../utils/AppError.js';
import { JwtPayload } from '../../types/index.js';
import type { StructuredAddressInput } from './address.validation.js';

function mergeAddressUpdate(
  current: StructuredAddress,
  input: StructuredAddressInput,
): ReturnType<typeof normalizeAddressFields> {
  return normalizeAddressFields({
    addressLine1:
      input.addressLine1 ??
      input.address ??
      current.addressLine1 ??
      current.address ??
      null,
    city: input.city ?? current.city,
    state: input.state ?? current.state,
    pincode: input.pincode ?? current.pincode,
  });
}

const ANALYTICS_PREVIEW_LIMIT = 10;
const ANALYTICS_FULL_LIMIT = 1000;

type AnalyticsQuery = { range: '7' | '30' | '90' | 'custom'; startDate?: string; endDate?: string };

function resolveAnalyticsPeriod(query: AnalyticsQuery) {
  const now = new Date();
  const rangeDays = query.range === 'custom' ? null : Number(query.range);
  const end = query.endDate ? new Date(query.endDate) : now;
  const start = query.startDate
    ? new Date(query.startDate)
    : new Date(end.getTime() - ((rangeDays ?? 30) - 1) * 24 * 60 * 60 * 1000);
  const periodDays = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)));
  return { start, end, periodDays };
}

function num(v: unknown) {
  return typeof v === 'bigint' ? Number(v) : Number(v || 0);
}

function formatAnalyticsDay(day: unknown): string {
  if (day instanceof Date && !Number.isNaN(day.getTime())) {
    const y = day.getFullYear();
    const m = String(day.getMonth() + 1).padStart(2, '0');
    const d = String(day.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const text = String(day ?? '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);
  const parsed = new Date(text);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return text.slice(0, 10);
}

function hasCompanyProfileFields(data: StructuredAddressInput & {
  companyName?: string;
  phone?: string;
  logo?: string;
}) {
  return (
    data.companyName !== undefined ||
    data.phone !== undefined ||
    data.logo !== undefined ||
    data.addressLine1 !== undefined ||
    data.address !== undefined ||
    data.city !== undefined ||
    data.state !== undefined ||
    data.pincode !== undefined
  );
}

export class ProfileService {
  async getProfile(user: JwtPayload) {
    const profile = await getUserProfile(user.userId);
    if (!profile) throw new AppError(404, 'User not found');
    return profile;
  }

  async updateProfile(
    user: JwtPayload,
    data: {
      companyName?: string;
      storeName?: string;
      retailerName?: string;
      email?: string;
      phone?: string;
      logo?: string;
    } & StructuredAddressInput,
  ) {
    if (data.email !== undefined) {
      if (user.role === Role.RETAILER) {
        throw new AppError(
          400,
          'Update your email in Account Settings → Security to verify your address.',
        );
      }
      const normalizedEmail = data.email.trim().toLowerCase();
      await ensureEmailAvailable(normalizedEmail, user.userId);
      await updateUserEmail(user.userId, normalizedEmail);
    }

    if (user.role === Role.MANUFACTURER || user.role === Role.ADMIN) {
      const manufacturer = await findManufacturerByUserId(user.userId);
      if (!manufacturer) {
        if (hasCompanyProfileFields(data)) {
          throw new AppError(
            403,
            'Company profile is only available for manufacturer accounts',
          );
        }
        return this.getProfile(user);
      }

      const phone =
        data.phone !== undefined ? formatPhoneForStorage(data.phone) : manufacturer.phone;
      if (data.phone !== undefined) {
        await ensurePhoneAvailable(phone, { manufacturerId: manufacturer.id });
      }

      const address = mergeAddressUpdate(manufacturer, data);
      return updateManufacturer(manufacturer.id, {
        companyName: data.companyName ?? manufacturer.companyName,
        ...address,
        phone: data.phone !== undefined ? phone : manufacturer.phone,
        logo: data.logo ?? manufacturer.logo,
      });
    }

    if (user.role === Role.RETAILER) {
      const retailer = await findRetailerByUserId(user.userId);
      if (!retailer) throw new AppError(404, 'Retailer profile not found');

      const phone =
        data.phone !== undefined ? formatPhoneForStorage(data.phone) : retailer.phone;
      if (data.phone !== undefined) {
        await ensurePhoneAvailable(phone, { retailerId: retailer.id });
      }

      const address = mergeAddressUpdate(retailer, data);
      await updateRetailer(retailer.id, {
        storeName: data.storeName ?? retailer.storeName,
        retailerName: data.retailerName !== undefined ? data.retailerName : retailer.retailerName,
        ...address,
        phone: data.phone !== undefined ? phone : retailer.phone,
        logo: data.logo ?? retailer.logo,
      });

      return this.getProfile(user);
    }

    if (PLATFORM_ROLES.includes(user.role as (typeof PLATFORM_ROLES)[number])) {
      if (hasCompanyProfileFields(data)) {
        throw new AppError(403, 'Company profile is only available for manufacturer accounts');
      }
      return this.getProfile(user);
    }

    throw new AppError(403, 'Cannot update profile');
  }

  async getDashboardStats(user: JwtPayload) {
    if (user.role === Role.MANUFACTURER || user.role === Role.ADMIN) {
      const manufacturer = await findManufacturerByUserId(user.userId);
      if (!manufacturer) throw new AppError(404, 'Manufacturer profile not found');

      const [retailerCount, templateCount, publicTemplates, totals] = await Promise.all([
        countRetailers('manufacturerId = ? AND status = ?', [manufacturer.id, 'ACTIVE']),
        countTemplates('manufacturerId = ?', [manufacturer.id]),
        countTemplates('manufacturerId = ? AND visibility = ?', [manufacturer.id, 'PUBLIC']),
        countAllTimeEventsForManufacturer(manufacturer.id),
      ]);

      return {
        activeRetailers: retailerCount,
        liveTemplates: publicTemplates,
        totalTemplates: templateCount,
        totalDownloads: Number(totals?.downloads ?? 0),
        totalShares: Number(totals?.shares ?? 0),
      };
    }

    if (user.role === Role.RETAILER) {
      const retailer = await findRetailerByUserId(user.userId);
      if (!retailer) throw new AppError(404, 'Retailer profile not found');

      const templates = await listTemplatesForRetailer(retailer.manufacturerId, retailer.id);
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const newTemplatesThisWeek = templates.filter(
        (t) => new Date(t.createdAt) >= weekAgo,
      ).length;
      const activityRows = await retailerStatsByIds([retailer.id]);
      const activity = activityRows[0];

      return {
        status: retailer.status,
        availableTemplates: templates.length,
        newTemplatesThisWeek,
        templatesDownloaded: Number(activity?.downloads ?? 0),
        templatesShared: Number(activity?.shares ?? 0),
        lastActivityAt: activity?.lastActivityAt
          ? new Date(activity.lastActivityAt).toISOString()
          : null,
      };
    }

    return {};
  }

  async getManufacturerAnalytics(
    user: JwtPayload,
    query: AnalyticsQuery,
  ) {
    if (user.role !== Role.MANUFACTURER && user.role !== Role.ADMIN) {
      throw new AppError(403, 'Manufacturer analytics is only available for manufacturers');
    }

    const manufacturer = await findManufacturerByUserId(user.userId);
    if (!manufacturer) throw new AppError(404, 'Manufacturer profile not found');

    const { start, end, periodDays } = resolveAnalyticsPeriod(query);
    const prevEnd = new Date(start.getTime() - 1);
    const prevStart = new Date(prevEnd.getTime() - periodDays * 24 * 60 * 60 * 1000);

    const [
      currentTotals,
      previousTotals,
      engagedRows,
      timelineRows,
      topRetailersRows,
      topCampaignRows,
      campaignRows,
    ] = await Promise.all([
      countEventsForManufacturerInRange(manufacturer.id, start, end),
      countEventsForManufacturerInRange(manufacturer.id, prevStart, prevEnd),
      distinctEngagedRetailers(manufacturer.id, start, end),
      timelineByDay(manufacturer.id, start, end),
      topRetailers(manufacturer.id, start, end, ANALYTICS_PREVIEW_LIMIT),
      topCampaigns(manufacturer.id, start, end, ANALYTICS_PREVIEW_LIMIT),
      campaignTable(manufacturer.id, start, end, ANALYTICS_PREVIEW_LIMIT),
    ]);

    const numLocal = num;
    const growth = (cur: number, prev: number) =>
      prev <= 0 ? (cur > 0 ? 100 : 0) : Math.round(((cur - prev) / prev) * 100);

    const downloads = currentTotals.downloads;
    const shares = currentTotals.shares;
    const prevDownloads = previousTotals.downloads;
    const prevShares = previousTotals.shares;
    const activeRetailers = engagedRows.length;
    const campaignReach = downloads + shares;
    const prevCampaignReach = prevDownloads + prevShares;

    const templatesPublished = await countTemplates('manufacturerId = ? AND createdAt <= ?', [
      manufacturer.id,
      end,
    ]);

    const recentShares = await findRecentActivityForManufacturer(manufacturer.id, start, end, 20);
    const newTemplates = await listTemplatesCreatedInRange(manufacturer.id, start, end, 6);
    const newRetailerRows = await dbQuery<import('mysql2/promise').RowDataPacket & { createdAt: Date; storeName: string }>(
      `SELECT createdAt, storeName FROM retailers
       WHERE manufacturerId = ? AND createdAt >= ? AND createdAt <= ?
       ORDER BY createdAt DESC LIMIT 6`,
      [manufacturer.id, start, end],
    );

    const timeline = [
      ...recentShares.map((row) => ({
        time: new Date(row.createdAt).toISOString(),
        message:
          row.eventType === 'share'
            ? `${row.storeName} shared ${row.templateName}`
            : `${row.storeName} downloaded ${row.templateName}`,
        type: row.eventType,
      })),
      ...newTemplates.map((t) => ({
        time: new Date(t.createdAt).toISOString(),
        message: `New campaign published: ${t.name}`,
        type: 'template',
      })),
      ...newRetailerRows.map((r) => ({
        time: new Date(r.createdAt).toISOString(),
        message: `New retailer added: ${r.storeName}`,
        type: 'retailer',
      })),
    ]
      .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
      .slice(0, 30);

    const retailers = topRetailersRows.map((r, idx) => {
      const d = numLocal(r.downloads);
      const s = numLocal(r.shares);
      return {
        rank: idx + 1,
        id: String(r.retailerId),
        name: r.retailerName,
        downloads: d,
        shares: s,
        engagementScore: d + s * 2,
      };
    });

    const topCampaignsList = topCampaignRows.map((c, idx) => ({
      rank: idx + 1,
      id: String(c.templateId),
      name: c.campaignName,
      downloads: numLocal(c.downloads),
      shares: numLocal(c.shares),
      reach: numLocal(c.downloads) + numLocal(c.shares),
      retailers: numLocal(c.retailers),
    }));

    const campaignTableRows = campaignRows.map((c) => {
      const d = numLocal(c.downloads);
      const s = numLocal(c.shares);
      const retailersCount = numLocal(c.retailers);
      return {
        id: String(c.templateId),
        campaign: c.campaignName,
        downloads: d,
        shares: s,
        retailers: retailersCount,
        engagement: d > 0 ? Math.round((s / d) * 100) : 0,
        createdAt: new Date(c.createdAt).toISOString(),
      };
    });

    const heatmapBaseRetailers = retailers.map((r) => r.name).slice(0, 6);
    const heatmapRows = await fetchHeatmap(manufacturer.id, start, end);
    const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const heatmapData = heatmapRows
      .filter((r) => heatmapBaseRetailers.includes(r.retailerName))
      .map((r) => ({
        retailer: r.retailerName,
        day: dayLabels[Math.max(0, Math.min(6, Number(r.dayNum) - 1))],
        value: num(r.value),
      }));

    return {
      range: { start: start.toISOString(), end: end.toISOString(), days: periodDays },
      kpis: {
        downloads: { value: downloads, growth: growth(downloads, prevDownloads) },
        shares: { value: shares, growth: growth(shares, prevShares) },
        activeRetailers: { value: activeRetailers, growth: growth(activeRetailers, 0) },
        campaignReach: { value: campaignReach, growth: growth(campaignReach, prevCampaignReach) },
      },
      trends: timelineRows.map((r) => ({
        date: formatAnalyticsDay(r.day),
        downloads: numLocal(r.downloads),
        shares: numLocal(r.shares),
      })),
      funnel: {
        templatesPublished,
        retailersAssigned: activeRetailers,
        downloads,
        shares,
        conversions: {
          downloadsFromAssigned: activeRetailers > 0 ? Math.round((downloads / activeRetailers) * 100) : 0,
          sharesFromDownloads: downloads > 0 ? Math.round((shares / downloads) * 100) : 0,
        },
      },
      topRetailers: retailers,
      topCampaigns: topCampaignsList,
      heatmap: heatmapData,
      timeline,
      campaignTable: campaignTableRows,
      insights: [
        topCampaignsList[0]
          ? `${topCampaignsList[0].name} performs best with ${topCampaignsList[0].downloads.toLocaleString()} downloads.`
          : 'No campaign downloads yet. Publish and assign templates to start collecting data.',
        retailers[0]
          ? `${retailers[0].name} is your top engaging retailer this period.`
          : 'No active retailer engagement detected this period.',
        shares > 0 && downloads > 0
          ? `Share conversion is ${Math.round((shares / downloads) * 100)}%. Focus on high-performing templates.`
          : 'Shares are still low; encourage retailers to share downloaded templates.',
      ],
    };
  }

  async getAnalyticsRetailersList(user: JwtPayload, query: AnalyticsQuery) {
    if (user.role !== Role.MANUFACTURER && user.role !== Role.ADMIN) {
      throw new AppError(403, 'Manufacturer analytics is only available for manufacturers');
    }
    const manufacturer = await findManufacturerByUserId(user.userId);
    if (!manufacturer) throw new AppError(404, 'Manufacturer profile not found');

    const { start, end, periodDays } = resolveAnalyticsPeriod(query);
    const rows = await topRetailers(manufacturer.id, start, end, ANALYTICS_FULL_LIMIT);

    return {
      range: { start: start.toISOString(), end: end.toISOString(), days: periodDays },
      retailers: rows.map((r, idx) => {
        const d = num(r.downloads);
        const s = num(r.shares);
        return {
          rank: idx + 1,
          id: String(r.retailerId),
          name: r.retailerName,
          downloads: d,
          shares: s,
          engagementScore: d + s * 2,
        };
      }),
    };
  }

  async getAnalyticsCampaignsList(user: JwtPayload, query: AnalyticsQuery) {
    if (user.role !== Role.MANUFACTURER && user.role !== Role.ADMIN) {
      throw new AppError(403, 'Manufacturer analytics is only available for manufacturers');
    }
    const manufacturer = await findManufacturerByUserId(user.userId);
    if (!manufacturer) throw new AppError(404, 'Manufacturer profile not found');

    const { start, end, periodDays } = resolveAnalyticsPeriod(query);
    const rows = await topCampaigns(manufacturer.id, start, end, ANALYTICS_FULL_LIMIT);

    return {
      range: { start: start.toISOString(), end: end.toISOString(), days: periodDays },
      campaigns: rows.map((c, idx) => ({
        rank: idx + 1,
        id: String(c.templateId),
        name: c.campaignName,
        downloads: num(c.downloads),
        shares: num(c.shares),
        reach: num(c.downloads) + num(c.shares),
        retailers: num(c.retailers),
      })),
    };
  }

  async getAnalyticsCampaignPerformanceList(user: JwtPayload, query: AnalyticsQuery) {
    if (user.role !== Role.MANUFACTURER && user.role !== Role.ADMIN) {
      throw new AppError(403, 'Manufacturer analytics is only available for manufacturers');
    }
    const manufacturer = await findManufacturerByUserId(user.userId);
    if (!manufacturer) throw new AppError(404, 'Manufacturer profile not found');

    const { start, end, periodDays } = resolveAnalyticsPeriod(query);
    const rows = await campaignTable(manufacturer.id, start, end, ANALYTICS_FULL_LIMIT);

    return {
      range: { start: start.toISOString(), end: end.toISOString(), days: periodDays },
      campaigns: rows.map((c) => {
        const d = num(c.downloads);
        const s = num(c.shares);
        return {
          id: String(c.templateId),
          campaign: c.campaignName,
          downloads: d,
          shares: s,
          retailers: num(c.retailers),
          engagement: d > 0 ? Math.round((s / d) * 100) : 0,
          createdAt: new Date(c.createdAt).toISOString(),
        };
      }),
    };
  }
}

export const profileService = new ProfileService();
