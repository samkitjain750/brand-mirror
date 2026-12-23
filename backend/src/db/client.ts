import mysql, { Pool, PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { env } from '../config/env.js';

let pool: Pool | null = null;

function createPool(): Pool {
  const url = new URL(env.DATABASE_URL);
  return mysql.createPool({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.replace(/^\//, ''),
    waitForConnections: true,
    connectionLimit: 10,
    dateStrings: false,
  });
}

export function getPool(): Pool {
  if (!pool) pool = createPool();
  return pool;
}

export async function query<T extends RowDataPacket = RowDataPacket>(
  sql: string,
  params: unknown[] = [],
  conn?: PoolConnection,
): Promise<T[]> {
  const runner = conn ?? getPool();
  const [rows] = await runner.query<T[]>(sql, params);
  return rows;
}

export async function queryOne<T extends RowDataPacket = RowDataPacket>(
  sql: string,
  params: unknown[] = [],
  conn?: PoolConnection,
): Promise<T | null> {
  const rows = await query<T>(sql, params, conn);
  return rows[0] ?? null;
}

export async function execute(
  sql: string,
  params: unknown[] = [],
  conn?: PoolConnection,
): Promise<ResultSetHeader> {
  const runner = conn ?? getPool();
  const [result] = await runner.execute<ResultSetHeader>(sql, params as never[]);
  return result;
}

export async function withTransaction<T>(fn: (conn: PoolConnection) => Promise<T>): Promise<T> {
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export function inClause(count: number): string {
  return count > 0 ? Array(count).fill('?').join(', ') : "''";
}

export function parseJson<T>(value: unknown): T {
  if (value == null) return value as T;
  if (typeof value === 'object') return value as T;
  return JSON.parse(String(value)) as T;
}

export async function connectDatabase(): Promise<void> {
  await getPool().query('SELECT 1');
}

export async function disconnectDatabase(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
