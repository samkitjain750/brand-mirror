export const Role = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  SUPPORT: 'SUPPORT',
  MANUFACTURER: 'MANUFACTURER',
  RETAILER: 'RETAILER',
} as const;
export type Role = (typeof Role)[keyof typeof Role];

export const PLATFORM_ROLES = [Role.SUPER_ADMIN, Role.ADMIN, Role.SUPPORT] as const;
export type PlatformRole = (typeof PLATFORM_ROLES)[number];

export const ManufacturerStatus = {
  ACTIVE: 'ACTIVE',
  SUSPENDED: 'SUSPENDED',
} as const;
export type ManufacturerStatus = (typeof ManufacturerStatus)[keyof typeof ManufacturerStatus];

export const ManufacturerPlan = {
  STARTER: 'STARTER',
  PROFESSIONAL: 'PROFESSIONAL',
  ENTERPRISE: 'ENTERPRISE',
} as const;
export type ManufacturerPlan = (typeof ManufacturerPlan)[keyof typeof ManufacturerPlan];

export const RetailerStatus = {
  ACTIVE: 'ACTIVE',
  HOLD: 'HOLD',
  INACTIVE: 'INACTIVE',
} as const;
export type RetailerStatus = (typeof RetailerStatus)[keyof typeof RetailerStatus];

export const TemplateVisibility = {
  PUBLIC: 'PUBLIC',
  PRIVATE: 'PRIVATE',
} as const;
export type TemplateVisibility = (typeof TemplateVisibility)[keyof typeof TemplateVisibility];

export const TemplatePublishScope = {
  ALL: 'ALL',
  GROUPS: 'GROUPS',
} as const;
export type TemplatePublishScope = (typeof TemplatePublishScope)[keyof typeof TemplatePublishScope];
