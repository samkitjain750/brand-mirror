import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { getBrandLogoAttachment } from '../emails/brandLogo.js';
import { buildPasswordResetEmail, buildVerificationEmail } from '../emails/templates.js';
import type { EmailDeviceContext } from '../emails/types.js';

function isEmailConfigured(): boolean {
  return Boolean(env.EMAIL_USER && env.EMAIL_PASS);
}

function getTransporter() {
  if (!isEmailConfigured()) return null;
  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: false,
    auth: {
      user: env.EMAIL_USER,
      pass: env.EMAIL_PASS?.replace(/\s/g, ''),
    },
  });
}

type SendMailPayload = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

async function sendMail({ to, subject, html, text }: SendMailPayload) {
  if (!isEmailConfigured()) {
    console.info(`[email:dev] To: ${to}\nSubject: ${subject}\n\n${text}`);
    return;
  }

  const transporter = getTransporter();
  if (!transporter) return;

  const logoAttachment = getBrandLogoAttachment();

  await transporter.sendMail({
    from: env.EMAIL_FROM,
    to,
    subject,
    text,
    html,
    attachments: logoAttachment ? [logoAttachment] : undefined,
  });
}

export async function sendVerificationEmail(
  to: string,
  otp: string,
  context?: EmailDeviceContext,
) {
  const { html, text } = buildVerificationEmail(otp, context);
  await sendMail({
    to,
    subject: 'Verify your email — Brand Mirror',
    html,
    text,
  });
}

export async function sendPasswordResetEmail(
  to: string,
  resetCode: string,
  context?: EmailDeviceContext,
) {
  const { html, text } = buildPasswordResetEmail(resetCode, context);
  await sendMail({
    to,
    subject: 'Reset your password — Brand Mirror',
    html,
    text,
  });
}
