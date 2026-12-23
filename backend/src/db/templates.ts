import { v4 as uuidv4 } from 'uuid';
import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { execute, inClause, parseJson, query, queryOne } from './client.js';
import type { TemplatePublishScope, TemplateVisibility } from './enums.js';
import type { TemplateRow } from './types.js';

function mapTemplate(row: TemplateRow) {
  return { ...row, editorJson: parseJson(row.editorJson) };
}

type BackgroundMediaType = 'image' | 'gif' | 'video';

function toTemplateListItem<T extends ReturnType<typeof mapTemplate>>(
  template: T,
) {
  const editorJson = template.editorJson as {
    backgroundType?: BackgroundMediaType;
    backgroundPoster?: string;
  } | undefined;
  const { editorJson: _omit, ...rest } = template;
  return {
    ...rest,
    backgroundType: editorJson?.backgroundType,
    backgroundPoster: editorJson?.backgroundPoster,
  };
}

export async function findTemplateById(id: string) {
  const row = await queryOne<TemplateRow>('SELECT * FROM templates WHERE id = ? LIMIT 1', [id]);
  return row ? mapTemplate(row) : null;
}

export async function findTemplateForManufacturer(manufacturerId: string, templateId: string) {
  const row = await queryOne<TemplateRow>(
    'SELECT * FROM templates WHERE id = ? AND manufacturerId = ? LIMIT 1',
    [templateId, manufacturerId],
  );
  return row ? mapTemplate(row) : null;
}

export async function findTemplateByNameForManufacturer(manufacturerId: string, name: string) {
  const trimmed = name.trim();
  const row = await queryOne<TemplateRow>(
    `SELECT * FROM templates
     WHERE manufacturerId = ?
       AND LOWER(TRIM(name)) = LOWER(?)
     LIMIT 1`,
    [manufacturerId, trimmed],
  );
  return row ? mapTemplate(row) : null;
}

export async function listTemplatesForManufacturer(manufacturerId: string) {
  const templates = await query<TemplateRow>(
    'SELECT * FROM templates WHERE manufacturerId = ? ORDER BY updatedAt DESC',
    [manufacturerId],
  );
  const withGroups = await attachTargetGroups(templates.map(mapTemplate));
  return withGroups.map(toTemplateListItem);
}

export async function listTemplatesForRetailer(manufacturerId: string, retailerId: string) {
  const templates = await query<TemplateRow>(
    `SELECT DISTINCT t.*
     FROM templates t
     WHERE t.manufacturerId = ?
       AND t.visibility = 'PUBLIC'
       AND (
         t.publishScope = 'ALL'
         OR (
           t.publishScope = 'GROUPS'
           AND EXISTS (
             SELECT 1 FROM template_group_targets tgt
             JOIN retailer_group_members m ON m.groupId = tgt.groupId
             WHERE tgt.templateId = t.id AND m.retailerId = ?
           )
         )
       )
     ORDER BY t.updatedAt DESC`,
    [manufacturerId, retailerId],
  );
  const mapped = templates.map(mapTemplate);
  const withGroups = await attachTargetGroups(mapped);
  const manufacturer = await queryOne<
    RowDataPacket & { companyName: string; logo: string | null; address: string | null }
  >(
    'SELECT companyName, logo, address FROM manufacturers WHERE id = ? LIMIT 1',
    [manufacturerId],
  );
  return withGroups.map((t) => ({
    ...toTemplateListItem(t),
    manufacturer: manufacturer
      ? { companyName: manufacturer.companyName, logo: manufacturer.logo, address: manufacturer.address }
      : undefined,
  }));
}

async function attachTargetGroups<T extends { id: string }>(templates: T[]) {
  if (!templates.length) return templates;
  const ids = templates.map((t) => t.id);
  const targets = await query<
    RowDataPacket & {
      templateId: string;
      groupId: string;
      group_id: string;
      group_name: string;
      group_color: string | null;
    }
  >(
    `SELECT tgt.templateId, tgt.groupId, g.id AS group_id, g.name AS group_name, g.color AS group_color
     FROM template_group_targets tgt
     JOIN retailer_groups g ON g.id = tgt.groupId
     WHERE tgt.templateId IN (${inClause(ids.length)})`,
    ids,
  );
  const byTemplate = new Map<string, Array<{ group: { id: string; name: string; color: string | null } }>>();
  for (const row of targets) {
    const list = byTemplate.get(row.templateId) ?? [];
    list.push({ group: { id: row.group_id, name: row.group_name, color: row.group_color } });
    byTemplate.set(row.templateId, list);
  }
  return templates.map((t) => ({ ...t, targetGroups: byTemplate.get(t.id) ?? [] }));
}

export async function getTemplateWithRelations(id: string) {
  const template = await findTemplateById(id);
  if (!template) return null;

  const manufacturer = await queryOne<
    RowDataPacket & { companyName: string; logo: string | null; address: string | null }
  >(
    'SELECT companyName, logo, address FROM manufacturers WHERE id = ? LIMIT 1',
    [template.manufacturerId],
  );

  const targets = await query<
    RowDataPacket & {
      groupId: string;
      group_id: string;
      group_name: string;
      group_color: string | null;
      retailerId: string;
    }
  >(
    `SELECT tgt.groupId, g.id AS group_id, g.name AS group_name, g.color AS group_color, m.retailerId
     FROM template_group_targets tgt
     JOIN retailer_groups g ON g.id = tgt.groupId
     LEFT JOIN retailer_group_members m ON m.groupId = g.id
     WHERE tgt.templateId = ?`,
    [id],
  );

  const groupMap = new Map<string, { group: { id: string; name: string; color: string | null; members: Array<{ retailerId: string }> } }>();
  for (const row of targets) {
    let entry = groupMap.get(row.group_id);
    if (!entry) {
      entry = {
        group: {
          id: row.group_id,
          name: row.group_name,
          color: row.group_color,
          members: [],
        },
      };
      groupMap.set(row.group_id, entry);
    }
    if (row.retailerId) {
      entry.group.members.push({ retailerId: row.retailerId });
    }
  }

  return {
    ...template,
    manufacturer,
    targetGroups: [...groupMap.values()],
  };
}

export async function createTemplate(data: {
  manufacturerId: string;
  name: string;
  caption?: string | null;
  backgroundImage?: string | null;
  visibility: TemplateVisibility;
  editorJson: object;
}) {
  const id = uuidv4();
  await execute(
    `INSERT INTO templates (id, manufacturerId, name, caption, backgroundImage, visibility, publishScope, editorJson, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, 'ALL', ?, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))`,
    [
      id,
      data.manufacturerId,
      data.name,
      data.caption ?? null,
      data.backgroundImage ?? null,
      data.visibility,
      JSON.stringify(data.editorJson),
    ],
  );
  return findTemplateById(id);
}

export async function updateTemplate(id: string, data: Record<string, unknown>) {
  const sets: string[] = [];
  const params: unknown[] = [];
  const allowed = ['name', 'caption', 'backgroundImage', 'visibility', 'publishScope', 'editorJson'] as const;
  for (const key of allowed) {
    if (key in data) {
      sets.push(`${key} = ?`);
      params.push(key === 'editorJson' ? JSON.stringify(data[key]) : data[key]);
    }
  }
  if (!sets.length) return findTemplateById(id);
  params.push(id);
  await execute(`UPDATE templates SET ${sets.join(', ')} WHERE id = ?`, params);
  return findTemplateById(id);
}

export async function deleteTemplate(id: string) {
  await execute('DELETE FROM templates WHERE id = ?', [id]);
}

export async function clearTemplateGroupTargets(templateId: string, conn?: PoolConnection) {
  await execute('DELETE FROM template_group_targets WHERE templateId = ?', [templateId], conn);
}

export async function addTemplateGroupTargets(
  templateId: string,
  groupIds: string[],
  conn?: PoolConnection,
) {
  for (const groupId of groupIds) {
    const id = uuidv4();
    await execute(
      'INSERT IGNORE INTO template_group_targets (id, templateId, groupId) VALUES (?, ?, ?)',
      [id, templateId, groupId],
      conn,
    );
  }
}

export async function publishTemplate(
  templateId: string,
  visibility: TemplateVisibility,
  publishScope: TemplatePublishScope,
  groupIds: string[],
) {
  const { withTransaction } = await import('./client.js');
  return withTransaction(async (conn) => {
    await clearTemplateGroupTargets(templateId, conn);
    if (groupIds.length) await addTemplateGroupTargets(templateId, groupIds, conn);
    await execute(
      'UPDATE templates SET visibility = ?, publishScope = ? WHERE id = ?',
      [visibility, publishScope, templateId],
      conn,
    );
    const template = await findTemplateById(templateId);
    if (!template) return null;
    const withGroups = (await attachTargetGroups([template]))[0];
    return withGroups;
  });
}

export async function countTemplates(whereSql: string, params: unknown[]) {
  const row = await queryOne<{ count: number } & RowDataPacket>(
    `SELECT COUNT(*) AS count FROM templates WHERE ${whereSql}`,
    params,
  );
  return Number(row?.count ?? 0);
}

export async function listTemplatesCreatedInRange(
  manufacturerId: string,
  start: Date,
  end: Date,
  limit: number,
) {
  return query<RowDataPacket & { createdAt: Date; name: string }>(
    `SELECT createdAt, name FROM templates
     WHERE manufacturerId = ? AND createdAt >= ? AND createdAt <= ?
     ORDER BY createdAt DESC LIMIT ?`,
    [manufacturerId, start, end, limit],
  );
}
