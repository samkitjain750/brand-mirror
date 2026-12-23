import { v4 as uuidv4 } from 'uuid';
import { execute } from './client.js';

export type PasswordResetLogAction =
  | 'REQUEST'
  | 'VERIFY_FAILED'
  | 'VERIFY_SUCCESS'
  | 'RESET_SUCCESS';

export async function logPasswordResetActivity(
  userId: string,
  email: string,
  action: PasswordResetLogAction,
  ipAddress?: string,
) {
  await execute(
    'INSERT INTO password_reset_logs (id, userId, email, action, ipAddress) VALUES (?, ?, ?, ?, ?)',
    [uuidv4(), userId, email, action, ipAddress ?? null],
  );
}
