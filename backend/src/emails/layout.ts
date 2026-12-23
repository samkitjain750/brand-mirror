import { brandLogoImgHtml } from './brandLogo.js';
import { EMAIL_COLORS, EMAIL_COPY } from './constants.js';
import { buildDeviceInfoRows } from './formatContext.js';
import type { TransactionalEmailParams } from './types.js';

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatCodeForDisplay(code: string): string {
  const digits = code.replace(/\D/g, '').slice(0, 6);
  if (digits.length === 6) {
    return `${digits.slice(0, 3)}&nbsp;${digits.slice(3)}`;
  }
  return escapeHtml(code);
}

function renderDeviceBlock(context: TransactionalEmailParams['context']): string {
  const rows = buildDeviceInfoRows(context);
  if (rows.length === 0) return '';

  const rowHtml = rows
    .map(
      (row) => `
        <tr>
          <td style="padding:6px 12px 6px 0;font-size:12px;color:${EMAIL_COLORS.textDim};vertical-align:top;width:96px;">${escapeHtml(row.label)}</td>
          <td style="padding:6px 0;font-size:12px;color:${EMAIL_COLORS.textMuted};vertical-align:top;">${escapeHtml(row.value)}</td>
        </tr>`,
    )
    .join('');

  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:28px 0 0;border-collapse:collapse;background:${EMAIL_COLORS.elevated};border:1px solid ${EMAIL_COLORS.cardBorder};border-radius:12px;">
      <tr>
        <td style="padding:16px 20px;">
          <p style="margin:0 0 10px;font-size:11px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:${EMAIL_COLORS.textDim};">Request details</p>
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;">${rowHtml}</table>
        </td>
      </tr>
    </table>`;
}

function renderFooter(): string {
  const year = new Date().getFullYear();
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-top:36px;border-collapse:collapse;">
      <tr>
        <td style="padding-top:28px;border-top:1px solid ${EMAIL_COLORS.cardBorder};text-align:center;">
          <p style="margin:0 0 12px;font-size:14px;font-weight:700;color:${EMAIL_COLORS.text};">${EMAIL_COPY.brandName}</p>
          <p style="margin:0;font-size:11px;color:${EMAIL_COLORS.textDim};">&copy; ${year} ${EMAIL_COPY.brandName}. All rights reserved.</p>
        </td>
      </tr>
    </table>`;
}

export function renderTransactionalEmail(
  params: TransactionalEmailParams,
): { html: string; text: string } {
  const logoHtml = brandLogoImgHtml();
  const codeDisplay = formatCodeForDisplay(params.code);
  const deviceBlock = renderDeviceBlock(params.context);
  const footer = renderFooter();

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <meta name="color-scheme" content="dark" />
  <meta name="supported-color-schemes" content="dark" />
  <title>${escapeHtml(params.title)}</title>
  <!--[if mso]><style type="text/css">body,table,td{font-family:Segoe UI,Arial,sans-serif!important;}</style><![endif]-->
  <style>
    @media only screen and (max-width: 620px) {
      .email-shell { width: 100% !important; }
      .email-pad { padding-left: 20px !important; padding-right: 20px !important; }
      .otp-code { font-size: 32px !important; letter-spacing: 0.28em !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:${EMAIL_COLORS.pageBg};-webkit-text-size-adjust:100%;">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${escapeHtml(params.preheader)}</div>
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:${EMAIL_COLORS.pageBg};border-collapse:collapse;">
    <tr>
      <td align="center" style="padding:32px 16px 48px;" class="email-pad">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" class="email-shell" style="max-width:600px;width:100%;border-collapse:collapse;">
          <tr>
            <td style="padding:0 0 24px;text-align:center;">
              ${logoHtml}
            </td>
          </tr>
          <tr>
            <td style="background:${EMAIL_COLORS.cardBg};border:1px solid ${EMAIL_COLORS.cardBorder};border-radius:16px;overflow:hidden;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;">
                <tr>
                  <td style="height:4px;background:linear-gradient(90deg,${EMAIL_COLORS.accentStart} 0%,${EMAIL_COLORS.accentEnd} 100%);font-size:0;line-height:0;">&nbsp;</td>
                </tr>
                <tr>
                  <td style="padding:36px 32px 32px;" class="email-pad">
                    <h1 style="margin:0 0 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:28px;font-weight:700;line-height:1.25;color:${EMAIL_COLORS.text};letter-spacing:-0.02em;">
                      ${escapeHtml(params.title)}
                    </h1>
                    <div style="margin:0 0 28px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.65;color:${EMAIL_COLORS.textMuted};">
                      ${params.introHtml}
                    </div>

                    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;">
                      <tr>
                        <td align="center">
                          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:400px;border-collapse:collapse;background:${EMAIL_COLORS.otpBg};border:1px solid ${EMAIL_COLORS.otpBorder};border-radius:14px;">
                            <tr>
                              <td align="center" style="padding:28px 24px 20px;">
                                <p style="margin:0 0 12px;font-size:11px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:${EMAIL_COLORS.accentCyan};">${escapeHtml(params.codeLabel)}</p>
                                <p class="otp-code" style="margin:0;font-family:'SF Mono',Menlo,Monaco,Consolas,'Liberation Mono','Courier New',monospace;font-size:38px;font-weight:700;line-height:1.2;color:${EMAIL_COLORS.text};letter-spacing:0.38em;">
                                  ${codeDisplay}
                                </p>
                              </td>
                            </tr>
                            <tr>
                              <td align="center" style="padding:0 24px 24px;">
                                <p style="margin:0;font-size:13px;line-height:1.5;color:${EMAIL_COLORS.textDim};">
                                  This code expires in <strong style="color:${EMAIL_COLORS.textMuted};">${params.expiryMinutes} minutes</strong>.
                                </p>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>

                    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-top:28px;border-collapse:collapse;background:${EMAIL_COLORS.warningBg};border:1px solid ${EMAIL_COLORS.warningBorder};border-radius:12px;">
                      <tr>
                        <td style="padding:16px 18px;">
                          <p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;line-height:1.6;color:${EMAIL_COLORS.warningText};">
                            <strong style="color:#fde68a;">Security notice:</strong> ${escapeHtml(params.securityWarning)}
                          </p>
                        </td>
                      </tr>
                    </table>

                    ${deviceBlock}

                    ${
                      params.footerNote
                        ? `<p style="margin:28px 0 0;font-size:13px;line-height:1.6;color:${EMAIL_COLORS.textDim};">${escapeHtml(params.footerNote)}</p>`
                        : ''
                    }
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td>${footer}</td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const deviceRows = buildDeviceInfoRows(params.context);
  const deviceText =
    deviceRows.length > 0
      ? `\n\nRequest details:\n${deviceRows.map((r) => `- ${r.label}: ${r.value}`).join('\n')}`
      : '';

  const text = `${params.title}

${params.preheader}

Your code: ${params.code}

This code expires in ${params.expiryMinutes} minutes.

Security notice: ${params.securityWarning}${deviceText}

${params.footerNote ? `${params.footerNote}\n\n` : ''}—
${EMAIL_COPY.brandName}
© ${new Date().getFullYear()} ${EMAIL_COPY.brandName}. All rights reserved.`;

  return { html, text };
}
