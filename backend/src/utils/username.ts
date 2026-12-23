import { findUserByUsername } from '../db/users.js';

export function normalizeUsernameInput(username: string): string {
  return username.trim().toLowerCase();
}

export async function findUserByExactUsername(username: string) {
  const normalized = normalizeUsernameInput(username);
  return findUserByUsername(normalized);
}

export async function isUsernameAvailable(username: string): Promise<boolean> {
  const user = await findUserByExactUsername(username);
  return !user;
}
