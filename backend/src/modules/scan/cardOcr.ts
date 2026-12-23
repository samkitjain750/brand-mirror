import { GoogleGenerativeAI } from '@google/generative-ai';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { env } from '../../config/env.js';

export type CardContactInfo = {
  company: string;
  firstName: string;
  lastName: string;
  name: string;
  designation: string;
  phones: string[];
  email: string;
  website: string;
  instagramHandle: string;
  address: string;
  city: string;
  state: string;
  country: string;
  rawText: string;
};

function mimeFromExt(ext: string) {
  switch (ext.toLowerCase()) {
    case 'png':
      return 'image/png';
    case 'gif':
      return 'image/gif';
    case 'webp':
      return 'image/webp';
    default:
      return 'image/jpeg';
  }
}

async function extractTextWithOcrSpace(imagePath: string): Promise<string> {
  const imageData = await fs.readFile(imagePath);
  const base64Image = imageData.toString('base64');
  const apiUrl = 'https://api.ocr.space/parse/imagebase64';
  const formData = new URLSearchParams();
  formData.append('base64Image', `data:image/jpeg;base64,${base64Image}`);
  formData.append('language', 'eng');
  formData.append('isOverlayRequired', 'false');
  formData.append('detectOrientation', 'true');
  formData.append('scale', 'true');
  formData.append('OCREngine', '2');

  const apiKey = env.OCR_SPACE_API_KEY || 'helloworld';
  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      apikey: apiKey,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: formData.toString(),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OCR Space API error: ${response.status} - ${errorText}`);
  }

  const result = (await response.json()) as {
    OCRExitCode?: number;
    ErrorMessage?: string;
    ParsedResults?: Array<{ ParsedText?: string }>;
  };

  if (result.OCRExitCode !== 1) {
    throw new Error(`OCR Space failed: ${result.ErrorMessage || 'Unknown error'}`);
  }

  const extractedText =
    result.ParsedResults?.map((block) => block.ParsedText ?? '').join('\n') ?? '';
  return extractedText.trim();
}

const EXTRACTION_PROMPT = `Extract contact information from this visiting card image. The card may contain text in English, Hindi (Devanagari script), or both languages.

Return a JSON object with the following structure:
{
  "company": "company or business name",
  "firstName": "person first name (if visible, otherwise empty string)",
  "lastName": "person last name (if visible, otherwise empty string)",
  "name": "full person name (if visible, otherwise empty string)",
  "designation": "job title or designation (if present, otherwise empty string)",
  "phones": ["phone1", "phone2", "phone3"],
  "email": "email address (if present, otherwise empty string)",
  "website": "website URL (if present, otherwise empty string)",
  "instagramHandle": "Instagram handle without @ (if present, otherwise empty string)",
  "address": "street address line (if present, otherwise empty string)",
  "city": "city (if present, otherwise empty string)",
  "state": "state (if present, otherwise empty string)",
  "country": "country (if present, otherwise empty string)",
  "rawText": "all text extracted from the card"
}

Important rules:
1. Extract the company/store name as the primary field
2. If names are in Hindi, transliterate to English
3. Extract up to 3 phone numbers
4. Split person name into firstName and lastName when possible
5. Return ONLY valid JSON, no markdown`;

const MODEL_NAMES = ['models/gemini-2.5-flash', 'models/gemini-2.5-pro', 'models/gemini-2.0-flash-exp'];

function splitName(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return { firstName: '', lastName: '' };
  if (parts.length === 1) return { firstName: parts[0], lastName: '' };
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') };
}

function normalizeContact(raw: Record<string, unknown>, fallbackRawText: string): CardContactInfo {
  const phones = Array.isArray(raw.phones)
    ? raw.phones.filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
    : [];
  const fullName = String(raw.name || raw.Name || '').trim();
  const split = splitName(fullName);
  const firstName = String(raw.firstName || raw.FirstName || split.firstName || '');
  const lastName = String(raw.lastName || raw.LastName || split.lastName || '');
  return {
    company: String(raw.company || raw.Company || ''),
    firstName,
    lastName,
    name: fullName || `${firstName} ${lastName}`.trim(),
    designation: String(raw.designation || raw.Designation || ''),
    phones,
    email: String(raw.email || raw.Email || ''),
    website: String(raw.website || raw.Website || ''),
    instagramHandle: String(raw.instagramHandle || raw.instagram || raw.Instagram || ''),
    address: String(raw.address || raw.Address || ''),
    city: String(raw.city || raw.City || ''),
    state: String(raw.state || raw.State || ''),
    country: String(raw.country || raw.Country || ''),
    rawText: String(raw.rawText || fallbackRawText),
  };
}

async function parseWithGeminiVision(base64Image: string, mimeType: string): Promise<CardContactInfo | null> {
  if (!env.GEMINI_API_KEY) return null;

  const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);
  for (const modelName of MODEL_NAMES) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent([
        { inlineData: { data: base64Image, mimeType } },
        EXTRACTION_PROMPT,
      ]);
      const text = (await result.response.text())
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .trim();
      return normalizeContact(JSON.parse(text) as Record<string, unknown>, text);
    } catch {
      continue;
    }
  }
  return null;
}

async function parseTextWithGemini(extractedText: string): Promise<CardContactInfo | null> {
  if (!env.GEMINI_API_KEY || !extractedText.trim()) return null;

  const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);
  const parsePrompt = `${EXTRACTION_PROMPT}\n\nExtracted text:\n${extractedText}`;

  for (const modelName of MODEL_NAMES) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent(parsePrompt);
      const text = (await result.response.text())
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .trim();
      return normalizeContact(JSON.parse(text) as Record<string, unknown>, extractedText);
    } catch {
      continue;
    }
  }
  return null;
}

function regexFallback(extractedText: string): CardContactInfo {
  const emailMatch = extractedText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/i);
  const phonePatterns = [
    /\+\d{1,3}[\s.-]?\d{4,5}[\s.-]?\d{5,6}/g,
    /\d{10,12}/g,
  ];
  const phoneMatches: string[] = [];
  for (const pattern of phonePatterns) {
    for (const match of extractedText.matchAll(pattern)) {
      const digits = match[0].replace(/\D/g, '');
      if (digits.length >= 10 && digits.length <= 15) phoneMatches.push(match[0].trim());
    }
  }
  return {
    company: '',
    firstName: '',
    lastName: '',
    name: '',
    designation: '',
    phones: [...new Set(phoneMatches)].slice(0, 3),
    email: emailMatch?.[0] ?? '',
    website: '',
    instagramHandle: '',
    address: '',
    city: '',
    state: '',
    country: '',
    rawText: extractedText,
  };
}

export async function extractContactFromImageBuffer(
  buffer: Buffer,
  originalName: string,
): Promise<CardContactInfo> {
  const ext = path.extname(originalName).replace('.', '') || 'jpg';
  const mimeType = mimeFromExt(ext);
  const tempPath = path.join(os.tmpdir(), `card-scan-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`);

  try {
    await fs.writeFile(tempPath, buffer);
    const base64Image = buffer.toString('base64');

    const visionResult = await parseWithGeminiVision(base64Image, mimeType);
    if (visionResult) return visionResult;

    let extractedText = '';
    try {
      extractedText = await extractTextWithOcrSpace(tempPath);
    } catch {
      return {
        company: '',
        firstName: '',
        lastName: '',
        name: '',
        designation: '',
        phones: [],
        email: '',
        website: '',
        instagramHandle: '',
        address: '',
        city: '',
        state: '',
        country: '',
        rawText: 'OCR extraction failed. Check GEMINI_API_KEY or OCR_SPACE_API_KEY.',
      };
    }

    const parsed = await parseTextWithGemini(extractedText);
    if (parsed) return parsed;

    return regexFallback(extractedText);
  } finally {
    await fs.unlink(tempPath).catch(() => undefined);
  }
}

export function cleanPhoneNumbers(phones: string[]) {
  const cleaned = phones
    .map((p) => {
      if (!p) return '';
      let value = p.trim().replace(/^\+91[\s-]?/i, '');
      value = value.replace(/[-\s]/g, '');
      return value;
    })
    .filter((p) => p.length > 0);
  return [...new Set(cleaned)];
}

export function mergeBothSides(front: CardContactInfo, back: CardContactInfo): CardContactInfo {
  return {
    company: front.company || back.company,
    firstName: front.firstName || back.firstName,
    lastName: front.lastName || back.lastName,
    name: front.name || back.name,
    designation: front.designation || back.designation,
    email: front.email || back.email,
    website: front.website || back.website,
    instagramHandle: front.instagramHandle || back.instagramHandle,
    address: front.address || back.address,
    city: front.city || back.city,
    state: front.state || back.state,
    country: front.country || back.country,
    phones: cleanPhoneNumbers([...(front.phones ?? []), ...(back.phones ?? [])]),
    rawText: `${front.rawText || ''}\n\n--- Back Side ---\n${back.rawText || ''}`.trim(),
  };
}

export function toScanResponse(info: CardContactInfo) {
  const phones = cleanPhoneNumbers(info.phones);
  const contactName = info.name.trim() || `${info.firstName} ${info.lastName}`.trim();
  return {
    firstName: info.firstName.trim(),
    lastName: info.lastName.trim(),
    designation: info.designation.trim(),
    storeName: info.company.trim(),
    retailerName: contactName,
    phone: phones[0] ?? '',
    phone2: phones[1] ?? '',
    phone3: phones[2] ?? '',
    whatsappNumber: phones[0] ?? '',
    email: info.email.trim(),
    website: info.website.trim(),
    instagramHandle: info.instagramHandle.trim(),
    address: info.address.trim(),
    city: info.city.trim(),
    state: info.state.trim(),
    country: info.country.trim(),
    rawText: info.rawText,
  };
}
