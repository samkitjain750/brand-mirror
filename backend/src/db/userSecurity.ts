import type { PoolConnection } from 'mysql2/promise';
import { execute, queryOne } from './client.js';
import type { UserRow } from './types.js';

export type UserSecurityRow = UserRow & {
  emailVerified: boolean;
  emailVerifiedAt: Date | null;
  verificationCode: string | null;
  verificationExpiry: Date | null;
  verificationAttempts: number;
  verificationLastSentAt: Date | null;
  resetCode: string | null;
  resetExpiry: Date | null;
  resetAttempts: number;
  resetRequestCount: number;
  resetRequestWindowStart: Date | null;
  resetLastSentAt: Date | null;
  passwordUpdatedAt: Date | null;
};

export function mapEmailVerificationStatus(user: Pick<UserSecurityRow, 'email' | 'emailVerified'>) {
  if (!user.email) return 'NOT_ADDED' as const;
  if (user.emailVerified) return 'VERIFIED' as const;
  return 'PENDING' as const;
}

export async function findUserSecurityById(id: string, conn?: PoolConnection) {
  return queryOne<UserSecurityRow>('SELECT * FROM users WHERE id = ? LIMIT 1', [id], conn);
}

export async function findRetailerUserByEmail(email: string) {
  return queryOne<UserSecurityRow>(
    `SELECT * FROM users WHERE email = ? AND role = 'RETAILER' LIMIT 1`,
    [email],
  );
}

export async function findRetailerUserByVerifiedEmail(email: string) {
  return queryOne<UserSecurityRow>(
    `SELECT * FROM users WHERE email = ? AND role = 'RETAILER' AND emailVerified = TRUE LIMIT 1`,
    [email],
  );
}

export async function setUserEmailPendingVerification(
  userId: string,
  email: string,
  code: string,
  expiry: Date,
  sentAt: Date,
  conn?: PoolConnection,
) {
  await execute(
    `UPDATE users SET
      email = ?,
      emailVerified = FALSE,
      emailVerifiedAt = NULL,
      verificationCode = ?,
      verificationExpiry = ?,
      verificationAttempts = 0,
      verificationLastSentAt = ?
    WHERE id = ?`,
    [email, code, expiry, sentAt, userId],
    conn,
  );
}

export async function clearEmailVerificationForUser(userId: string, conn?: PoolConnection) {
  await execute(
    `UPDATE users SET
      emailVerified = FALSE,
      emailVerifiedAt = NULL,
      verificationCode = NULL,
      verificationExpiry = NULL,
      verificationAttempts = 0,
      verificationLastSentAt = NULL
    WHERE id = ?`,
    [userId],
    conn,
  );
}

export async function markEmailVerified(userId: string, conn?: PoolConnection) {
  const now = new Date();
  await execute(
    `UPDATE users SET
      emailVerified = TRUE,
      emailVerifiedAt = ?,
      verificationCode = NULL,
      verificationExpiry = NULL,
      verificationAttempts = 0,
      verificationLastSentAt = NULL
    WHERE id = ?`,
    [now, userId],
    conn,
  );
}

export async function incrementVerificationAttempts(userId: string, conn?: PoolConnection) {
  await execute(
    'UPDATE users SET verificationAttempts = verificationAttempts + 1 WHERE id = ?',
    [userId],
    conn,
  );
}

export async function setPasswordResetCode(
  userId: string,
  code: string,
  expiry: Date,
  sentAt: Date,
  requestCount: number,
  windowStart: Date,
  conn?: PoolConnection,
) {
  await execute(
    `UPDATE users SET
      resetCode = ?,
      resetExpiry = ?,
      resetAttempts = 0,
      resetLastSentAt = ?,
      resetRequestCount = ?,
      resetRequestWindowStart = ?
    WHERE id = ?`,
    [code, expiry, sentAt, requestCount, windowStart, userId],
    conn,
  );
}

export async function incrementResetAttempts(userId: string, conn?: PoolConnection) {
  await execute('UPDATE users SET resetAttempts = resetAttempts + 1 WHERE id = ?', [userId], conn);
}

export async function clearPasswordResetState(userId: string, conn?: PoolConnection) {
  await execute(
    `UPDATE users SET
      resetCode = NULL,
      resetExpiry = NULL,
      resetAttempts = 0
    WHERE id = ?`,
    [userId],
    conn,
  );
}

export async function updatePasswordWithTimestamp(
  userId: string,
  passwordHash: string,
  conn?: PoolConnection,
) {
  const now = new Date();
  await execute(
    'UPDATE users SET passwordHash = ?, passwordUpdatedAt = ? WHERE id = ?',
    [passwordHash, now, userId],
    conn,
  );
}
