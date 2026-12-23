import { mapEmailVerificationStatus, type UserSecurityRow } from '../db/userSecurity.js';
import { isPlaceholderRetailerEmail } from './securityCodes.js';

export function buildUserSecurityFields(user: UserSecurityRow | null | undefined) {
  if (!user) {
    return {
      emailVerified: false,
      emailVerifiedAt: null as string | null,
      emailVerificationStatus: 'NOT_ADDED' as const,
    };
  }

  const email = isPlaceholderRetailerEmail(user.email) ? null : user.email;

  return {
    email,
    emailVerified: Boolean(user.emailVerified) && Boolean(email),
    emailVerifiedAt: user.emailVerifiedAt
      ? new Date(user.emailVerifiedAt).toISOString()
      : null,
    emailVerificationStatus: email
      ? mapEmailVerificationStatus({ email, emailVerified: Boolean(user.emailVerified) })
      : ('NOT_ADDED' as const),
  };
}
