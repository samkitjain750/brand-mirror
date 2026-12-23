import { v4 as uuidv4 } from 'uuid';
import type { PoolConnection } from 'mysql2/promise';
import { execute, queryOne } from './client.js';
import type { RefreshTokenRow } from './types.js';

export async function createRefreshToken(userId: string, token: string, expiresAt: Date) {
  const id = uuidv4();
  await execute(
    'INSERT INTO refresh_tokens (id, token, userId, expiresAt) VALUES (?, ?, ?, ?)',
    [id, token, userId, expiresAt],
  );
}

export async function findRefreshToken(token: string) {
  return queryOne<RefreshTokenRow>(
    'SELECT * FROM refresh_tokens WHERE token = ? LIMIT 1',
    [token],
  );
}

export async function deleteRefreshTokensByToken(token: string, conn?: PoolConnection) {
  await execute('DELETE FROM refresh_tokens WHERE token = ?', [token], conn);
}

export async function deleteRefreshTokensByUserId(userId: string, conn?: PoolConnection) {
  await execute('DELETE FROM refresh_tokens WHERE userId = ?', [userId], conn);
}
