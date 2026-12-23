import { v4 as uuidv4 } from 'uuid';
import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { execute, query, queryOne } from './client.js';

export interface AuditLogRow extends RowDataPacket {
  id: string;
  actorUserId: string | null;
  actorUsername: string | null;
  action: string;
  entityType: string | null;
  entityId: string | null;
  metadata: unknown;
  ipAddress: string | null;
  createdAt: Date;
}

export async function writeAuditLog(
  data: {
    actorUserId?: string | null;
    actorUsername?: string | null;
    action: string;
    entityType?: string | null;
    entityId?: string | null;
    metadata?: unknown;
    ipAddress?: string | null;
  },
  conn?: PoolConnection,
) {
  const id = uuidv4();
  await execute(
    `INSERT INTO audit_logs (
       id, actorUserId, actorUsername, action, entityType, entityId, metadata, ipAddress, createdAt
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP(3))`,
    [
      id,
      data.actorUserId ?? null,
      data.actorUsername ?? null,
      data.action,
      data.entityType ?? null,
      data.entityId ?? null,
      data.metadata ? JSON.stringify(data.metadata) : null,
      data.ipAddress ?? null,
    ],
    conn,
  );
  return id;
}

export async function listRecentAuditLogs(limit = 50) {
  return query<AuditLogRow>(
    `SELECT * FROM audit_logs ORDER BY createdAt DESC LIMIT ?`,
    [limit],
  );
}
