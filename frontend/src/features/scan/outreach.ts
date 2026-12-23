import { contactPhone } from '@/design-system/brand';
import type { ScannedCardData } from '@/features/scan/types';

export const OUTREACH_SITE_URL = 'https://brandmirror.socialsolicitor.tech';
export const OUTREACH_SUPPORT_EMAIL = 'sanyam@socialsolicitor.in';
export const OUTREACH_DEMO_BOOKING_URL = `${OUTREACH_SITE_URL}/#contact`;
export const OUTREACH_EXHIBITION_NAME = 'Bharat Tex 2026';
export const OUTREACH_BRAND_NAME = 'House of Print';
export const OUTREACH_FOUNDER_NAME = 'Naman Toshniwal';
export const OUTREACH_FOUNDER_PHONE = '83027 28383';

export function formatPhoneForWhatsApp(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits;
}

export function phoneMatchKey(phone: string): string {
  return formatPhoneForWhatsApp(phone) || phone.replace(/\D/g, '');
}

export function getScannedPhones(card: ScannedCardData): string[] {
  const seen = new Set<string>();
  const unique: string[] = [];

  for (const raw of [card.phone, card.phone2, card.phone3, card.whatsappNumber]) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = phoneMatchKey(trimmed);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(trimmed);
  }

  return unique;
}

function resolveFirstName(
  card: Pick<ScannedCardData, 'firstName' | 'lastName' | 'retailerName'>,
): string {
  const first = card.firstName.trim();
  if (first) return first;
  const fromRetailer = card.retailerName.trim().split(/\s+/)[0];
  if (fromRetailer) return fromRetailer;
  const fromFull = `${card.firstName} ${card.lastName}`.trim().split(/\s+/)[0];
  return fromFull || 'there';
}

function resolveCompanyName(card: Pick<ScannedCardData, 'storeName'>): string {
  return card.storeName.trim() || 'your company';
}

export function buildThankYouMessage(
  _lead: Pick<ScannedCardData, 'storeName' | 'retailerName' | 'firstName' | 'lastName'>,
): string {
  return `Thank you for connecting with *${OUTREACH_BRAND_NAME}* at ${OUTREACH_EXHIBITION_NAME}.
We sincerely appreciate your time and the opportunity to connect. We look forward to creating impactful print solutions and visual stories for your brand in the future.

Warm Regards,
*${OUTREACH_FOUNDER_NAME}*
Founder, ${OUTREACH_BRAND_NAME}
📞 +91 ${OUTREACH_FOUNDER_PHONE}`;
}

export function buildRetailerCredentialsMessage(credentials: {
  storeName: string;
  username: string;
  password: string;
  loginUrl: string;
}): string {
  const storeLabel = credentials.storeName.trim() || 'Retailers';

  return `✨ नमस्ते ${storeLabel}! ✨
हम BrandMirror हैं – आपका ultimate partner, जिससे आप अपने store के लिए instantly personalized creatives बना सकते हैं! 🎨
अब आप बिना किसी designer के झंझट के, अपने store का logo, नाम, और address बस एक क्लिक में जोड़ सकते हैं! 🏬
आपका login तैयार है – नीचे दिए गए link पर tap करें और सीधे अपने dashboard पर पहुँचें:
🆔 ID: ${credentials.username}
🔑 Password: ${credentials.password}
👉 Link: ${credentials.loginUrl}
तो चलिए, अब campaigns को lightning speed में live करें! ⚡🚀`;
}

export function buildOutreachMessage(
  lead: Pick<ScannedCardData, 'storeName' | 'retailerName' | 'firstName' | 'lastName'>,
): string {
  const firstName = resolveFirstName(lead);
  const companyName = resolveCompanyName(lead);

  return `Hi ${firstName} Ji 👋

It was great meeting you at ${OUTREACH_EXHIBITION_NAME}.

As discussed, Brand Mirror helps manufacturers instantly distribute marketing campaigns to their retailer network with automatic retailer branding.

✅ Publish once, distribute everywhere
✅ Auto-add retailer logo, name & contact details
✅ No more WhatsApp file sharing or designer dependency
✅ Ensure retailers always use approved creatives
✅ Track downloads, engagement & campaign reach

For ${companyName}, this can help streamline marketing across your retailer network and improve retailer participation.

🌐 ${OUTREACH_SITE_URL}

📱 Sanyam Jain: +91 ${contactPhone}

📅 Book a Demo:
${OUTREACH_DEMO_BOOKING_URL}

Would love to show you how it can work for ${companyName}.

Regards,
Team Brand Mirror`;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const digits = formatPhoneForWhatsApp(phone);
  const encoded = encodeURIComponent(message);
  return digits ? `https://wa.me/${digits}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}
