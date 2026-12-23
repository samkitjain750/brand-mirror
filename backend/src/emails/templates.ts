import { OTP_EXPIRY_MINUTES, RESET_EXPIRY_MINUTES } from '../utils/securityCodes.js';
import { renderTransactionalEmail } from './layout.js';
import type { EmailDeviceContext } from './types.js';

export function buildVerificationEmail(otp: string, context?: EmailDeviceContext) {
  return renderTransactionalEmail({
      preheader: `Your Brand Mirror verification code is ${otp}. It expires in ${OTP_EXPIRY_MINUTES} minutes.`,
      title: 'Verify your email',
      introHtml: `<p style="margin:0 0 12px;">Use the code below to verify your retailer account email for <strong style="color:#e2e8f0;">Brand Mirror</strong>.</p>
        <p style="margin:0;">Enter this code on the Store Profile security screen to finish setup.</p>`,
      codeLabel: 'Your verification code',
      code: otp,
      expiryMinutes: OTP_EXPIRY_MINUTES,
      securityWarning:
        'Never share this code with anyone. Brand Mirror staff will never ask for your verification code by email, chat, or phone.',
      footerNote:
        "If you didn't request this code, you can safely ignore this email. Your account won't change until the code is entered.",
      context,
  });
}

export function buildPasswordResetEmail(resetCode: string, context?: EmailDeviceContext) {
  return renderTransactionalEmail({
      preheader: `Your Brand Mirror password reset code is ${resetCode}. It expires in ${RESET_EXPIRY_MINUTES} minutes.`,
      title: 'Reset your password',
      introHtml: `<p style="margin:0 0 12px;">We received a request to reset the password for your <strong style="color:#e2e8f0;">Brand Mirror</strong> retailer account.</p>
        <p style="margin:0;">Enter the code below on the forgot-password screen to choose a new password.</p>`,
      codeLabel: 'Your reset code',
      code: resetCode,
      expiryMinutes: RESET_EXPIRY_MINUTES,
      securityWarning:
        'Do not forward this email or share your reset code. If you did not request a password reset, ignore this message and your password will stay the same.',
      footerNote:
        'For account access issues, contact your manufacturer administrator or Brand Mirror support.',
      context,
  });
}
