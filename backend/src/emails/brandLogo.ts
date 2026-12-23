import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

/** CID referenced in HTML — must match nodemailer attachment cid. */
export const BRAND_LOGO_CID = 'brandmirror-logo@brandmirror';

const logoDir = path.dirname(fileURLToPath(import.meta.url));
export const BRAND_LOGO_PATH = path.join(logoDir, 'assets', 'logo-white.png');

/** Display width in email HTML (asset is 2× for retina). */
export const BRAND_LOGO_DISPLAY_WIDTH = 200;

export function getBrandLogoAttachment(): {
  filename: string;
  path: string;
  cid: string;
} | null {
  if (!fs.existsSync(BRAND_LOGO_PATH)) return null;
  return {
    filename: 'brand-mirror-logo.png',
    path: BRAND_LOGO_PATH,
    cid: BRAND_LOGO_CID,
  };
}

/** PNG via CID — Gmail and Outlook do not reliably render SVG data URIs. */
export function brandLogoImgHtml(): string {
  const attachment = getBrandLogoAttachment();
  if (!attachment) {
    return brandLogoTextFallbackHtml();
  }
  return `<img src="cid:${BRAND_LOGO_CID}" alt="Brand Mirror" width="${BRAND_LOGO_DISPLAY_WIDTH}" style="display:block;margin:0 auto;height:auto;max-width:${BRAND_LOGO_DISPLAY_WIDTH}px;border:0;" />`;
}

function brandLogoTextFallbackHtml(): string {
  return `<p style="margin:0;text-align:center;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:20px;font-weight:700;color:#f8fafc;letter-spacing:-0.02em;">Brand Mirror</p>`;
}
