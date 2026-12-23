import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(3001),
  DATABASE_URL: z.string(),
  JWT_ACCESS_SECRET: z.string().min(16),
  JWT_REFRESH_SECRET: z.string().min(16),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  STORAGE_DRIVER: z.enum(['local', 's3']).default('local'),
  STORAGE_LOCAL_PATH: z.string().default('./uploads'),
  STORAGE_BASE_URL: z.string().default('http://localhost:3001/uploads'),
  AWS_S3_BUCKET: z.string().optional(),
  AWS_S3_REGION: z.string().optional(),
  AWS_ACCESS_KEY_ID: z.string().optional(),
  AWS_SECRET_ACCESS_KEY: z.string().optional(),
  /** Run orphan upload cleanup every N hours (0 = disabled). */
  UPLOAD_CLEANUP_INTERVAL_HOURS: z.coerce.number().default(0),
  /** Skip deleting files modified within this many hours. */
  UPLOAD_CLEANUP_MIN_AGE_HOURS: z.coerce.number().default(1),
  EMAIL_USER: z.string().optional(),
  EMAIL_PASS: z.string().optional(),
  EMAIL_FROM: z.string().default('Brand Mirror <noreply@brandmirror.app>'),
  EMAIL_SUPPORT: z.string().default('support@brandmirror.app'),
  SMTP_HOST: z.string().default('smtp.gmail.com'),
  SMTP_PORT: z.coerce.number().default(587),
  GEMINI_API_KEY: z.string().optional(),
  OCR_SPACE_API_KEY: z.string().optional(),
  /** Manufacturer UUID for pitch-scan retailer onboarding (optional if username is set). */
  PITCH_MANUFACTURER_ID: z.string().uuid().optional(),
  /** Manufacturer username for pitch-scan onboarding when ID is not set. */
  PITCH_MANUFACTURER_USERNAME: z.string().default('mfg_admin'),
  /** Public app URL used in retailer login links from pitch onboarding. */
  PITCH_LOGIN_BASE_URL: z.string().url().default('https://brandmirror.socialsolicitor.tech'),
  /** Thank-you template name used in pitch scan outreach (manufacturer templates). */
  PITCH_THANK_YOU_TEMPLATE_NAME: z.string().default('Thank You Message'),
  /** Optional fixed template UUID — overrides name lookup when set. */
  PITCH_THANK_YOU_TEMPLATE_ID: z.string().uuid().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
