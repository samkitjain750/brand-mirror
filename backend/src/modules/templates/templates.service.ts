import { Role, TemplateVisibility } from '../../db/enums.js';
import { findManufacturerById, findManufacturerByUserId } from '../../db/manufacturers.js';
import {
  findRetailerWithManufacturerByUserId,
  mapRetailerWithManufacturer,
} from '../../db/retailers.js';
import {
  createTemplate,
  deleteTemplate,
  findTemplateForManufacturer,
  getTemplateWithRelations,
  listTemplatesForManufacturer,
  listTemplatesForRetailer,
  publishTemplate,
  updateTemplate,
} from '../../db/templates.js';
import { listGroupsByIds } from '../../db/groups.js';
import { formatFullAddress } from '../../utils/address.js';
import { AppError } from '../../utils/AppError.js';
import { DEFAULT_EDITOR_JSON, EditorJson, JwtPayload } from '../../types/index.js';
import { resolveRetailerLogo } from '../../utils/storeLogo.js';
import { listBrandLogos } from '../assets/brandLogos.service.js';

export class TemplatesService {
  private async getManufacturerId(user: JwtPayload): Promise<string | null> {
    const manufacturer = await findManufacturerByUserId(user.userId);
    return manufacturer?.id ?? null;
  }

  private async getRetailer(user: JwtPayload) {
    const row = await findRetailerWithManufacturerByUserId(user.userId);
    return row ? mapRetailerWithManufacturer(row) : null;
  }

  async findAll(user: JwtPayload) {
    if (user.role === Role.MANUFACTURER || user.role === Role.ADMIN) {
      const manufacturerId = await this.getManufacturerId(user);
      if (!manufacturerId) throw new AppError(404, 'Manufacturer profile not found');
      return listTemplatesForManufacturer(manufacturerId);
    }

    if (user.role === Role.RETAILER) {
      const retailer = await this.getRetailer(user);
      if (!retailer) throw new AppError(404, 'Retailer profile not found');
      return listTemplatesForRetailer(retailer.manufacturerId, retailer.id);
    }

    throw new AppError(403, 'Insufficient permissions');
  }

  async findById(user: JwtPayload, id: string) {
    const template = await getTemplateWithRelations(id);
    if (!template) throw new AppError(404, 'Template not found');

    if (user.role === Role.RETAILER) {
      const retailer = await this.getRetailer(user);
      if (!retailer || retailer.manufacturerId !== template.manufacturerId) {
        throw new AppError(403, 'Access denied');
      }
      if (template.visibility === TemplateVisibility.PRIVATE) {
        throw new AppError(403, 'Template is private');
      }
      if (template.publishScope === 'GROUPS') {
        const hasAccess = template.targetGroups.some((target) =>
          target.group.members?.some((member) => member.retailerId === retailer.id),
        );
        if (!hasAccess) throw new AppError(403, 'Template is not published for your group');
      }
    } else if (user.role === Role.MANUFACTURER) {
      const manufacturerId = await this.getManufacturerId(user);
      if (template.manufacturerId !== manufacturerId) {
        throw new AppError(403, 'Access denied');
      }
    }

    return template;
  }

  async create(
    user: JwtPayload,
    data: {
      name: string;
      caption?: string;
      backgroundImage?: string;
      visibility?: TemplateVisibility;
      editorJson: EditorJson;
    },
  ) {
    const manufacturerId = await this.getManufacturerId(user);
    if (!manufacturerId) throw new AppError(404, 'Manufacturer profile not found');

    return createTemplate({
      manufacturerId,
      name: data.name,
      caption: data.caption,
      backgroundImage: data.backgroundImage,
      visibility: data.visibility ?? TemplateVisibility.PUBLIC,
      editorJson: data.editorJson,
    });
  }

  async update(user: JwtPayload, id: string, data: Record<string, unknown>) {
    const manufacturerId = await this.getManufacturerId(user);
    const template = await findTemplateForManufacturer(manufacturerId ?? '', id);
    if (!template) throw new AppError(404, 'Template not found');
    return updateTemplate(id, data);
  }

  async delete(user: JwtPayload, id: string) {
    const manufacturerId = await this.getManufacturerId(user);
    const template = await findTemplateForManufacturer(manufacturerId ?? '', id);
    if (!template) throw new AppError(404, 'Template not found');
    await deleteTemplate(id);
  }

  async publish(user: JwtPayload, id: string, visibility: TemplateVisibility, groupIds: string[] = []) {
    const manufacturerId = await this.getManufacturerId(user);
    const template = await findTemplateForManufacturer(manufacturerId ?? '', id);
    if (!template) throw new AppError(404, 'Template not found');

    const selectedGroups =
      visibility === TemplateVisibility.PUBLIC && groupIds.length
        ? await listGroupsByIds(manufacturerId!, groupIds)
        : [];

    const publishScope =
      visibility === TemplateVisibility.PUBLIC && selectedGroups.length ? 'GROUPS' : 'ALL';

    const updated = await publishTemplate(
      id,
      visibility,
      publishScope,
      selectedGroups.map((g) => g.id),
    );

    return updated;
  }

  async getPreviewData(user: JwtPayload, templateId: string) {
    const template = await this.findById(user, templateId);
    const editorJson = template.editorJson as unknown as EditorJson;

    const manufacturerRecord = await findManufacturerById(template.manufacturerId);
    const manufacturerLogos = manufacturerRecord
      ? await listBrandLogos(manufacturerRecord.id, manufacturerRecord.logo)
      : [];

    let manufacturerLogo = manufacturerRecord?.logo ?? template.manufacturer?.logo ?? null;
    if (!manufacturerLogo && manufacturerLogos.length) {
      manufacturerLogo =
        manufacturerLogos.find((l) => l.isPrimary)?.url ?? manufacturerLogos[0]?.url ?? null;
    }
    let manufacturerName = manufacturerRecord?.companyName ?? template.manufacturer?.companyName ?? '';
    let manufacturerAddress =
      formatFullAddress(manufacturerRecord ?? template.manufacturer) || '';
    let manufacturerPhone = manufacturerRecord?.phone ?? '';
    let retailerLogo: string | null = null;
    let retailerName = 'Retailer Name';
    let storeName = 'Store Name';
    let retailerAddress = 'Retailer Address';
    let retailerPhone = 'Retailer Phone';

    if (user.role === Role.RETAILER) {
      const retailer = await this.getRetailer(user);
      retailerLogo = resolveRetailerLogo(retailer?.logo, retailer?.storeName);
      storeName = retailer?.storeName ?? '';
      retailerName = retailer?.retailerName?.trim() || storeName;
      retailerAddress = retailer?.address ?? '';
      retailerPhone = retailer?.phone ?? '';
      const mfg = retailer?.manufacturer;
      if (!manufacturerLogo) manufacturerLogo = mfg?.logo ?? null;
      if (!manufacturerName) manufacturerName = mfg?.companyName ?? '';
      if (!manufacturerAddress) manufacturerAddress = formatFullAddress(mfg) || '';
      if (!manufacturerPhone) manufacturerPhone = mfg?.phone ?? '';
    }

    return {
      template,
      editorJson,
      resolved: {
        manufacturerLogo,
        manufacturerLogos: manufacturerLogos.map((logo) => ({
          id: logo.id,
          name: logo.name,
          url: logo.url,
          isPrimary: logo.isPrimary,
        })),
        manufacturerName,
        manufacturerAddress,
        manufacturerPhone,
        retailerLogo,
        retailerName,
        storeName,
        retailerAddress,
        retailerPhone,
      },
    };
  }

  getDefaultEditorJson(): EditorJson {
    return DEFAULT_EDITOR_JSON;
  }
}

export const templatesService = new TemplatesService();
