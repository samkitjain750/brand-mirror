import type { EmailVerificationStatus, User } from '@/types';
import { isPlaceholderRetailerEmail } from '@/utils/userEmail';

export function getEmailVerificationStatus(user: User | null | undefined): EmailVerificationStatus {
  if (user?.emailVerificationStatus) return user.emailVerificationStatus;
  if (!user?.email || isPlaceholderRetailerEmail(user.email)) return 'NOT_ADDED';
  if (user.emailVerified) return 'VERIFIED';
  return 'PENDING';
}

export function retailerNeedsEmailVerification(user: User | null | undefined): boolean {
  return user?.role === 'RETAILER' && getEmailVerificationStatus(user) !== 'VERIFIED';
}

export function retailerHasEmail(user: User | null | undefined): boolean {
  return Boolean(user?.email && !isPlaceholderRetailerEmail(user.email));
}
