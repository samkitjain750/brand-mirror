import type { EmailDeviceContext } from './types.js';

function formatRequestedAt(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  }).format(date);
}

/** Lightweight UA summary without extra dependencies. */
function summarizeUserAgent(ua: string): string {
  const trimmed = ua.trim();
  if (!trimmed) return 'Unknown device';

  let browser = 'Browser';
  if (/Edg\//i.test(trimmed)) browser = 'Microsoft Edge';
  else if (/Chrome\//i.test(trimmed) && !/Chromium/i.test(trimmed)) browser = 'Chrome';
  else if (/Safari\//i.test(trimmed) && !/Chrome/i.test(trimmed)) browser = 'Safari';
  else if (/Firefox\//i.test(trimmed)) browser = 'Firefox';

  let os = '';
  if (/Windows/i.test(trimmed)) os = 'Windows';
  else if (/Mac OS X|Macintosh/i.test(trimmed)) os = 'macOS';
  else if (/Android/i.test(trimmed)) os = 'Android';
  else if (/iPhone|iPad|iOS/i.test(trimmed)) os = 'iOS';
  else if (/Linux/i.test(trimmed)) os = 'Linux';

  return os ? `${browser} on ${os}` : browser;
}

export function buildDeviceInfoRows(
  context?: EmailDeviceContext,
): { label: string; value: string }[] {
  if (!context) return [];

  const rows: { label: string; value: string }[] = [];
  const at = context.requestedAt ?? new Date();
  rows.push({ label: 'Time (UTC)', value: formatRequestedAt(at) });

  if (context.ipAddress) {
    rows.push({ label: 'IP address', value: context.ipAddress });
  }
  if (context.userAgent) {
    rows.push({ label: 'Device', value: summarizeUserAgent(context.userAgent) });
  }

  return rows;
}
