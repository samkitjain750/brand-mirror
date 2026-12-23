import { v4 as uuidv4 } from 'uuid';
import type { PoolConnection } from 'mysql2/promise';
import { execute, queryOne } from './client.js';
import type { Role } from './enums.js';
import type { UserRow } from './types.js';

export async function findUserById(id: string, conn?: PoolConnection) {
  return queryOne<UserRow>('SELECT * FROM users WHERE id = ? LIMIT 1', [id], conn);
}

export async function findUserByUsername(username: string) {
  return queryOne<UserRow>('SELECT * FROM users WHERE username = ? LIMIT 1', [username]);
}

export async function findUserByEmail(email: string) {
  return queryOne<UserRow>('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
}

export async function findUserByEmailExcludingId(email: string, excludeId: string) {
  return queryOne<UserRow>('SELECT id FROM users WHERE email = ? AND id <> ? LIMIT 1', [
    email,
    excludeId,
  ]);
}

export async function createUser(
  data: { username: string; email: string | null; passwordHash: string; role: Role },
  conn?: PoolConnection,
) {
  const id = uuidv4();
  await execute(
    `INSERT INTO users (id, username, email, passwordHash, role, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))`,
    [id, data.username, data.email, data.passwordHash, data.role],
    conn,
  );
  return findUserById(id, conn);
}

export async function updateUserEmail(id: string, email: string | null, conn?: PoolConnection) {
  await execute('UPDATE users SET email = ? WHERE id = ?', [email, id], conn);
}

export async function updateUserPassword(id: string, passwordHash: string, conn?: PoolConnection) {
  await execute('UPDATE users SET passwordHash = ? WHERE id = ?', [passwordHash, id], conn);
}

export async function deleteUser(id: string, conn?: PoolConnection) {
  await execute('DELETE FROM users WHERE id = ?', [id], conn);
}

export async function upsertUserByUsername(
  username: string,
  data: { email: string; passwordHash: string; role: Role },
) {
  const existing = await findUserByUsername(username);
  if (existing) return existing;
  return createUser({ username, email: data.email, passwordHash: data.passwordHash, role: data.role });
}
