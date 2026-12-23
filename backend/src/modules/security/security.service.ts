import bcrypt from 'bcryptjs';
import { deleteRefreshTokensByUserId } from '../../db/authTokens.js';
import { logPasswordResetActivity } from '../../db/passwordResetLogs.js';
import { findUserByEmailExcludingId } from '../../db/users.js';
import {
  clearEmailVerificationForUser,
  clearPasswordResetState,
  findRetailerUserByEmail,
  findRetailerUserByVerifiedEmail,
  findUserSecurityById,
  incrementResetAttempts,
  incrementVerificationAttempts,
  mapEmailVerificationStatus,
  markEmailVerified,
  setPasswordResetCode,
  setUserEmailPendingVerification,
  updatePasswordWithTimestamp,
} from '../../db/userSecurity.js';
import type { EmailDeviceContext } from '../../emails/types.js';
import { sendPasswordResetEmail, sendVerificationEmail } from '../../services/email.service.js';
import { AppError } from '../../utils/AppError.js';
import { validateNewPassword } from '../../utils/passwordPolicy.js';
import {
  addMinutes,
  generateSixDigitCode,
  isExpired,
  isPlaceholderRetailerEmail,
  MAX_OTP_ATTEMPTS,
  MAX_RESET_REQUESTS_PER_HOUR,
  OTP_EXPIRY_MINUTES,
  RESEND_COOLDOWN_SECONDS,
  RESET_EXPIRY_MINUTES,
} from '../../utils/securityCodes.js';
import { env } from '../../config/env.js';
import { Role } from '../../db/enums.js';
import { JwtPayload } from '../../types/index.js';

function verificationResponseExtras(code: string) {
  return env.NODE_ENV === 'development' ? { devCode: code } : {};
}

function assertRetailer(user: JwtPayload) {
  if (user.role !== Role.RETAILER) {
    throw new AppError(403, 'Email verification is only available for retailer accounts');
  }
}

function assertResendCooldown(lastSent: Date | null | undefined) {
  if (!lastSent) return;
  const elapsed = Date.now() - new Date(lastSent).getTime();
  if (elapsed < RESEND_COOLDOWN_SECONDS * 1000) {
    const wait = Math.ceil((RESEND_COOLDOWN_SECONDS * 1000 - elapsed) / 1000);
    throw new AppError(429, `Please wait ${wait} seconds before requesting another code`);
  }
}

export class SecurityService {
  async getEmailSecurityStatus(userId: string) {
    const user = await findUserSecurityById(userId);
    if (!user) throw new AppError(404, 'User not found');

    const email = isPlaceholderRetailerEmail(user.email) ? null : user.email;
    const status = mapEmailVerificationStatus({
      email,
      emailVerified: Boolean(user.emailVerified) && Boolean(email),
    });
    return {
      email,
      status,
      emailVerified: Boolean(user.emailVerified) && Boolean(email),
      emailVerifiedAt: user.emailVerifiedAt
        ? new Date(user.emailVerifiedAt).toISOString()
        : null,
      resendAvailableAt: user.verificationLastSentAt
        ? new Date(
            new Date(user.verificationLastSentAt).getTime() + RESEND_COOLDOWN_SECONDS * 1000,
          ).toISOString()
        : null,
    };
  }

  async requestEmailVerification(
    actor: JwtPayload,
    email: string,
    context?: EmailDeviceContext,
  ) {
    assertRetailer(actor);
    const user = await findUserSecurityById(actor.userId);
    if (!user) throw new AppError(404, 'User not found');

    assertResendCooldown(user.verificationLastSentAt);

    const existing = await findUserByEmailExcludingId(email, actor.userId);
    if (existing) throw new AppError(409, 'Email already in use');

    const code = generateSixDigitCode();
    const now = new Date();
    const expiry = addMinutes(now, OTP_EXPIRY_MINUTES);

    await setUserEmailPendingVerification(actor.userId, email, code, expiry, now);
    try {
      await sendVerificationEmail(email, code, context);
    } catch {
      throw new AppError(
        503,
        'Could not send verification email. Check server email settings or try again shortly.',
      );
    }

    return {
      message: 'Verification code sent',
      status: 'PENDING' as const,
      email,
      expiresInMinutes: OTP_EXPIRY_MINUTES,
      ...verificationResponseExtras(code),
    };
  }

  async resendEmailVerification(actor: JwtPayload, context?: EmailDeviceContext) {
    assertRetailer(actor);
    const user = await findUserSecurityById(actor.userId);
    if (!user) throw new AppError(404, 'User not found');
    if (!user.email || user.emailVerified) {
      throw new AppError(400, 'No pending email verification to resend');
    }

    assertResendCooldown(user.verificationLastSentAt);

    const code = generateSixDigitCode();
    const now = new Date();
    const expiry = addMinutes(now, OTP_EXPIRY_MINUTES);
    await setUserEmailPendingVerification(user.id, user.email, code, expiry, now);
    try {
      await sendVerificationEmail(user.email, code, context);
    } catch {
      throw new AppError(
        503,
        'Could not send verification email. Check server email settings or try again shortly.',
      );
    }

    return {
      message: 'Verification code resent',
      expiresInMinutes: OTP_EXPIRY_MINUTES,
      ...verificationResponseExtras(code),
    };
  }

  async verifyEmailCode(actor: JwtPayload, code: string) {
    assertRetailer(actor);
    const user = await findUserSecurityById(actor.userId);
    if (!user) throw new AppError(404, 'User not found');
    if (!user.email) throw new AppError(400, 'Add an email address before verifying');
    if (user.emailVerified) {
      return { message: 'Email already verified', status: 'VERIFIED' as const };
    }

    if ((user.verificationAttempts ?? 0) >= MAX_OTP_ATTEMPTS) {
      throw new AppError(429, 'Too many verification attempts. Request a new code.');
    }

    if (isExpired(user.verificationExpiry)) {
      throw new AppError(400, 'Verification code has expired. Please resend a new code.');
    }

    if (user.verificationCode !== code) {
      await incrementVerificationAttempts(user.id);
      throw new AppError(400, 'Invalid verification code');
    }

    await markEmailVerified(user.id);
    return { message: 'Email verified successfully', status: 'VERIFIED' as const };
  }

  async requestPasswordReset(email: string, context?: EmailDeviceContext) {
    const retailer = await findRetailerUserByEmail(email);

    if (!retailer) {
      return {
        message: 'If the email is registered and verified, a reset code has been sent.',
      };
    }

    if (isPlaceholderRetailerEmail(retailer.email) || !retailer.emailVerified) {
      throw new AppError(
        400,
        'This account does not have a verified email address. Please contact your manufacturer administrator.',
      );
    }

    const user = retailer;

    const now = new Date();
    assertResendCooldown(user.resetLastSentAt);

    const windowStart = user.resetRequestWindowStart
      ? new Date(user.resetRequestWindowStart)
      : null;
    let requestCount = user.resetRequestCount ?? 0;

    if (!windowStart || now.getTime() - windowStart.getTime() > 60 * 60 * 1000) {
      requestCount = 0;
    }

    if (requestCount >= MAX_RESET_REQUESTS_PER_HOUR) {
      throw new AppError(429, 'Too many reset requests. Try again in an hour.');
    }

    const code = generateSixDigitCode();
    const expiry = addMinutes(now, RESET_EXPIRY_MINUTES);

    await setPasswordResetCode(
      user.id,
      code,
      expiry,
      now,
      requestCount + 1,
      requestCount === 0 || !windowStart ? now : windowStart,
    );
    await sendPasswordResetEmail(email, code, context);
    await logPasswordResetActivity(user.id, email, 'REQUEST', context?.ipAddress);

    return { message: 'If the email is registered and verified, a reset code has been sent.' };
  }

  async resetPasswordWithCode(
    email: string,
    code: string,
    password: string,
    confirmPassword: string,
    ipAddress?: string,
  ) {
    if (password !== confirmPassword) {
      throw new AppError(400, 'Passwords do not match');
    }

    const policyError = validateNewPassword(password);
    if (policyError) throw new AppError(400, policyError);

    const user = await findRetailerUserByVerifiedEmail(email);
    if (!user) {
      throw new AppError(400, 'Invalid or expired reset code');
    }

    if (isExpired(user.resetExpiry)) {
      throw new AppError(400, 'Reset code has expired. Request a new code.');
    }

    if (user.resetCode !== code) {
      await incrementResetAttempts(user.id);
      await logPasswordResetActivity(user.id, email, 'VERIFY_FAILED', ipAddress);
      throw new AppError(400, 'Invalid reset code');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await updatePasswordWithTimestamp(user.id, passwordHash);
    await clearPasswordResetState(user.id);
    await deleteRefreshTokensByUserId(user.id);
    await logPasswordResetActivity(user.id, email, 'RESET_SUCCESS', ipAddress);

    return { message: 'Password updated successfully' };
  }
}

export const securityService = new SecurityService();
