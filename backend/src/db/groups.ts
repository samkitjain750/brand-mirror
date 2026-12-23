import { v4 as uuidv4 } from 'uuid';
import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { execute, inClause, query, queryOne } from './client.js';
import type { RetailerGroupRow } from './types.js';

export async function listGroupsForManufacturer(manufacturerId: string) {
  const groups = await query<RetailerGroupRow>(
    'SELECT * FROM retailer_groups WHERE manufacturerId = ? ORDER BY name ASC',
    [manufacturerId],
  );
  if (!groups.length) return [];

  const groupIds = groups.map((g) => g.id);
  const members = await query<
    RowDataPacket & {
      groupId: string;
      retailerId: string;
      storeName: string;
      status: string;
    }
  >(
    `SELECT m.groupId, r.id AS retailerId, r.storeName, r.status
     FROM retailer_group_members m
     JOIN retailers r ON r.id = m.retailerId
     WHERE m.groupId IN (${inClause(groupIds.length)})`,
    groupIds,
  );

  const membersByGroup = new Map<string, Array<{ retailer: { id: string; storeName: string; status: string } }>>();
  for (const row of members) {
    const list = membersByGroup.get(row.groupId) ?? [];
    list.push({ retailer: { id: row.retailerId, storeName: row.storeName, status: row.status } });
    membersByGroup.set(row.groupId, list);
  }

  return groups.map((g) => ({
    ...g,
    members: membersByGroup.get(g.id) ?? [],
  }));
}

export async function findGroupForManufacturer(manufacturerId: string, groupId: string) {
  return queryOne<RetailerGroupRow>(
    'SELECT * FROM retailer_groups WHERE id = ? AND manufacturerId = ? LIMIT 1',
    [groupId, manufacturerId],
  );
}

export async function findGroupById(groupId: string, conn?: PoolConnection) {
  return queryOne<RetailerGroupRow>(
    'SELECT * FROM retailer_groups WHERE id = ? LIMIT 1',
    [groupId],
    conn,
  );
}

export async function createGroup(
  data: { manufacturerId: string; name: string; color?: string | null },
  conn?: PoolConnection,
) {
  const id = uuidv4();
  await execute(
    `INSERT INTO retailer_groups (id, manufacturerId, name, color, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))`,
    [id, data.manufacturerId, data.name, data.color ?? null],
    conn,
  );
  return findGroupById(id, conn);
}

export async function updateGroupRecord(
  groupId: string,
  data: { name: string; color: string | null },
  conn?: PoolConnection,
) {
  await execute('UPDATE retailer_groups SET name = ?, color = ? WHERE id = ?', [
    data.name,
    data.color,
    groupId,
  ], conn);
}

export async function deleteGroup(groupId: string, conn?: PoolConnection) {
  await execute('DELETE FROM retailer_groups WHERE id = ?', [groupId], conn);
}

export async function replaceGroupMembers(
  groupId: string,
  retailerIds: string[],
  conn?: PoolConnection,
) {
  await execute('DELETE FROM retailer_group_members WHERE groupId = ?', [groupId], conn);
  for (const retailerId of retailerIds) {
    const id = uuidv4();
    await execute(
      `INSERT IGNORE INTO retailer_group_members (id, groupId, retailerId, createdAt)
       VALUES (?, ?, ?, CURRENT_TIMESTAMP(3))`,
      [id, groupId, retailerId],
      conn,
    );
  }
}

export async function replaceRetailerGroups(
  retailerId: string,
  groupIds: string[],
  conn?: PoolConnection,
) {
  await execute('DELETE FROM retailer_group_members WHERE retailerId = ?', [retailerId], conn);
  for (const groupId of groupIds) {
    const id = uuidv4();
    await execute(
      `INSERT IGNORE INTO retailer_group_members (id, groupId, retailerId, createdAt)
       VALUES (?, ?, ?, CURRENT_TIMESTAMP(3))`,
      [id, groupId, retailerId],
      conn,
    );
  }
}

export async function listGroupsByIds(manufacturerId: string, groupIds: string[]) {
  if (!groupIds.length) return [];
  return query<RetailerGroupRow>(
    `SELECT * FROM retailer_groups WHERE manufacturerId = ? AND id IN (${inClause(groupIds.length)})`,
    [manufacturerId, ...groupIds],
  );
}

export async function getGroupWithMembers(groupId: string, conn?: PoolConnection) {
  const group = await findGroupById(groupId, conn);
  if (!group) return null;
  const members = await query<
    RowDataPacket & { retailerId: string; storeName: string; status: string }
  >(
    `SELECT r.id AS retailerId, r.storeName, r.status
     FROM retailer_group_members m
     JOIN retailers r ON r.id = m.retailerId
     WHERE m.groupId = ?`,
    [groupId],
    conn,
  );
  return {
    ...group,
    members: members.map((m) => ({ retailer: { id: m.retailerId, storeName: m.storeName, status: m.status } })),
  };
}
