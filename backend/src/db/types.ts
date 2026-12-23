import type { RowDataPacket } from 'mysql2/promise';
import type { RetailerStatus, Role, TemplatePublishScope, TemplateVisibility } from './enums.js';

export interface UserRow extends RowDataPacket {
  id: string;
  username: string;
  email: string | null;
  emailVerified?: boolean;
  emailVerifiedAt?: Date | null;
  verificationCode?: string | null;
  verificationExpiry?: Date | null;
  verificationAttempts?: number;
  verificationLastSentAt?: Date | null;
  resetCode?: string | null;
  resetExpiry?: Date | null;
  resetAttempts?: number;
  resetRequestCount?: number;
  resetRequestWindowStart?: Date | null;
  resetLastSentAt?: Date | null;
  passwordUpdatedAt?: Date | null;
  passwordHash: string;
  role: Role;
  createdAt: Date;
  updatedAt: Date;
}

export interface ManufacturerRow extends RowDataPacket {
  id: string;
  userId: string;
  companyName: string;
  logo: string | null;
  address: string | null;
  addressLine1: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  phone: string | null;
  contactName: string | null;
  contactEmail: string | null;
  status: string;
  plan: string;
  maxRetailers: number | null;
  maxTemplates: number | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ManufacturerLogoRow extends RowDataPacket {
  id: string;
  manufacturerId: string;
  name: string;
  url: string;
  isPrimary: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface RetailerRow extends RowDataPacket {
  id: string;
  userId: string;
  manufacturerId: string;
  storeName: string;
  retailerName: string | null;
  logo: string | null;
  address: string | null;
  addressLine1: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  phone: string | null;
  status: RetailerStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface TemplateRow extends RowDataPacket {
  id: string;
  manufacturerId: string;
  name: string;
  caption: string | null;
  backgroundImage: string | null;
  visibility: TemplateVisibility;
  publishScope: TemplatePublishScope;
  editorJson: unknown;
  createdAt: Date;
  updatedAt: Date;
}

export interface RetailerGroupRow extends RowDataPacket {
  id: string;
  manufacturerId: string;
  name: string;
  color: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface RefreshTokenRow extends RowDataPacket {
  id: string;
  token: string;
  userId: string;
  expiresAt: Date;
  createdAt: Date;
}
