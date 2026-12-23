import { api } from './api';
import type {
  ApiResponse,
  DashboardStats,
  ManufacturerAnalytics,
  AnalyticsRetailersList,
  LoginResponse,
  RetailerAnalytics,
  Retailer,
  Template,
  TemplateListItem,
  TemplatePreviewData,
  User,
  EditorJson,
  BackgroundUploadResult,
} from '@/types';

export const authApi = {
  login: (username: string, password: string) =>
    api.post<ApiResponse<LoginResponse>>('/auth/login', { username, password }),
  logout: (refreshToken: string) => api.post('/auth/logout', { refreshToken }),
};

export const securityApi = {
  getEmailStatus: () => api.get<ApiResponse<import('@/types').EmailSecurityStatus>>('/security/email'),
  requestEmailVerification: (email: string) =>
    api.post('/security/email/request', { email }),
  resendEmailVerification: () => api.post('/security/email/resend'),
  verifyEmailCode: (code: string) => api.post('/security/email/verify', { code }),
  requestPasswordReset: (email: string) =>
    api.post('/security/forgot-password/request', { email }),
  resetPassword: (data: {
    email: string;
    code: string;
    password: string;
    confirmPassword: string;
  }) => api.post('/security/forgot-password/reset', data),
};

export const profileApi = {
  get: () => api.get<ApiResponse<User>>('/profile'),
  update: (data: Record<string, unknown>) => api.put('/profile', data),
  getDashboard: () => api.get<ApiResponse<DashboardStats>>('/profile/dashboard'),
  getAnalytics: (params?: { range?: '7' | '30' | '90' | 'custom'; startDate?: string; endDate?: string }) =>
    api.get<ApiResponse<ManufacturerAnalytics>>('/profile/analytics', { params }),
  getAnalyticsRetailers: (params?: { range?: '7' | '30' | '90' | 'custom'; startDate?: string; endDate?: string }) =>
    api.get<ApiResponse<AnalyticsRetailersList>>('/profile/analytics/retailers', { params }),
};

export const retailersApi = {
  getAll: () =>
    api.get<ApiResponse<Retailer[]>>('/retailers', { params: { all: 'true' } }),
  list: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: 'ALL' | 'ACTIVE' | 'INACTIVE';
    groupIds?: string;
  }) =>
    api.get<ApiResponse<import('@/types').PaginatedResponse<Retailer>>>('/retailers', { params }),
  create: (data: Record<string, unknown>) => api.post<ApiResponse<Retailer>>('/retailers', data),
  update: (id: string, data: Record<string, unknown>) =>
    api.put<ApiResponse<Retailer>>(`/retailers/${id}`, data),
  delete: (id: string) => api.delete(`/retailers/${id}`),
  getGroups: () => api.get<ApiResponse<import('@/types').RetailerGroup[]>>('/retailers/groups'),
  createGroup: (data: Record<string, unknown>) =>
    api.post<ApiResponse<import('@/types').RetailerGroup>>('/retailers/groups', data),
  updateGroup: (id: string, data: Record<string, unknown>) =>
    api.put<ApiResponse<import('@/types').RetailerGroup>>(`/retailers/groups/${id}`, data),
  deleteGroup: (id: string) => api.delete(`/retailers/groups/${id}`),
  assignGroups: (retailerId: string, groupIds: string[]) =>
    api.put<ApiResponse<Retailer>>(`/retailers/${retailerId}/groups`, { groupIds }),
  getAnalytics: (retailerId: string) =>
    api.get<ApiResponse<RetailerAnalytics>>(`/retailers/${retailerId}/analytics`),
  resetPassword: (retailerId: string) =>
    api.post<
      ApiResponse<{
        retailer: { id: string; storeName: string; phone?: string | null; username?: string | null };
        password: string;
      }>
    >(`/retailers/${retailerId}/reset-password`),
  checkUsernameAvailability: (username: string) =>
    api.get<ApiResponse<{ available: boolean }>>('/retailers/username-availability', {
      params: { username },
    }),
  checkEmailAvailability: (email: string, excludeUserId?: string) =>
    api.get<ApiResponse<{ available: boolean }>>('/retailers/email-availability', {
      params: { email, excludeUserId },
    }),
  checkPhoneAvailability: (phone: string, excludeRetailerId?: string) =>
    api.get<ApiResponse<{ available: boolean }>>('/retailers/phone-availability', {
      params: { phone, excludeRetailerId },
    }),
};

export const scanApi = {
  extract: (formData: FormData) =>
    api.post<ApiResponse<import('@/features/scan/types').ScannedCardData>>('/scan/extract', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  onboardRetailer: (formData: FormData) =>
    api.post<
      ApiResponse<import('@/features/scan/types').RetailerOnboardingResult>
    >('/scan/onboard-retailer', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getOutreachCardPreview: (retailerId: string) =>
    api.get<ApiResponse<TemplatePreviewData>>(`/scan/outreach-card/${retailerId}/preview`),
  previewThankYouCard: (data: {
    storeName: string;
    retailerName?: string;
    phone?: string;
    address?: string;
  }) => api.post<ApiResponse<TemplatePreviewData>>('/scan/outreach-card/preview', data),
};

export const leadsApi = {
  createExhibition: (data: Record<string, unknown>) =>
    api.post<ApiResponse<{ id: string; score: number; tier: import('@/types').LeadTier }>>(
      '/leads/exhibition',
      data,
    ),
  markWhatsAppSent: (id: string) => api.post(`/leads/exhibition/${id}/whatsapp-sent`),
};

export const demoRequestsApi = {
  create: (data: Record<string, unknown>) =>
    api.post<ApiResponse<{ id: string }>>('/demo-requests', data),
};

export const templatesApi = {
  getAll: () => api.get<ApiResponse<TemplateListItem[]>>('/templates'),
  getById: (id: string) => api.get<ApiResponse<Template>>(`/templates/${id}`),
  getPreview: (id: string) => api.get<ApiResponse<TemplatePreviewData>>(`/templates/${id}/preview`),
  getDefaultEditor: () => api.get<ApiResponse<EditorJson>>('/templates/editor/default'),
  create: (data: Record<string, unknown>) => api.post<ApiResponse<Template>>('/templates', data),
  update: (id: string, data: Record<string, unknown>) =>
    api.put<ApiResponse<Template>>(`/templates/${id}`, data),
  delete: (id: string) => api.delete(`/templates/${id}`),
  publish: (id: string, visibility: 'PUBLIC' | 'PRIVATE', groupIds?: string[]) =>
    api.post<ApiResponse<Template>>(`/templates/${id}/publish`, { visibility, groupIds }),
};

export const assetsApi = {
  getBrandLogos: () => api.get<ApiResponse<import('@/types').BrandLogo[]>>('/assets/brand-logos'),
  uploadBrandLogo: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return api.post<ApiResponse<import('@/types').BrandLogo>>('/assets/brand-logos', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  deleteBrandLogo: (logoId: string) => api.delete(`/assets/brand-logos/${logoId}`),
  setPrimaryBrandLogo: (logoId: string) =>
    api.patch<ApiResponse<import('@/types').BrandLogo>>(`/assets/brand-logos/${logoId}/primary`),
  uploadLogo: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return api.post('/assets/logo', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  uploadBackground: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return api.post<ApiResponse<BackgroundUploadResult>>('/assets/background', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  trackDownload: (templateId: string) => api.post(`/assets/${templateId}/download`),
  trackShare: (templateId: string) => api.post(`/assets/${templateId}/share`),
};

export const adminApi = {
  getDashboard: () => api.get<ApiResponse<import('@/types').AdminDashboardData>>('/admin/dashboard'),
  listManufacturers: () =>
    api.get<ApiResponse<import('@/types').AdminManufacturerListItem[]>>('/admin/manufacturers'),
  getManufacturer: (id: string) =>
    api.get<ApiResponse<import('@/types').AdminManufacturerDetail>>(`/admin/manufacturers/${id}`),
  createManufacturer: (data: {
    companyName: string;
    contactName?: string;
    contactEmail?: string;
    email?: string;
    phone?: string;
    username: string;
    password: string;
    plan: import('@/types').ManufacturerPlan;
    maxRetailers?: number | null;
    maxTemplates?: number | null;
  }) => api.post<ApiResponse<import('@/types').AdminManufacturerDetail>>('/admin/manufacturers', data),
  updateManufacturer: (
    id: string,
    data: Partial<{
      companyName: string;
      contactName: string;
      contactEmail: string;
      phone: string;
      status: import('@/types').ManufacturerStatus;
      plan: import('@/types').ManufacturerPlan;
      maxRetailers: number | null;
      maxTemplates: number | null;
    }>,
  ) => api.patch<ApiResponse<import('@/types').AdminManufacturerDetail>>(`/admin/manufacturers/${id}`, data),
  resetManufacturerPassword: (id: string, password: string) =>
    api.post(`/admin/manufacturers/${id}/reset-password`, { password }),
  listRetailers: (params?: {
    manufacturerId?: string;
    state?: string;
    city?: string;
    status?: string;
  }) =>
    api.get<ApiResponse<import('@/types').AdminRetailerListItem[]>>('/admin/retailers', { params }),
  listLeads: (params?: { tier?: import('@/types').LeadTier; search?: string }) =>
    api.get<ApiResponse<import('@/types').ExhibitionLead[]>>('/admin/leads', { params }),
  getLeadStats: () =>
    api.get<
      ApiResponse<{ hot: number; warm: number; cold: number; total: number }>
    >('/admin/leads/stats'),
  getLead: (id: string) =>
    api.get<ApiResponse<import('@/types').ExhibitionLead>>(`/admin/leads/${id}`),
  listDemoRequests: (params?: {
    status?: import('@/types').DemoRequestStatus;
    search?: string;
  }) =>
    api.get<ApiResponse<import('@/types').DemoRequest[]>>('/admin/demo-requests', { params }),
  getDemoRequestStats: () =>
    api.get<ApiResponse<import('@/types').DemoRequestStats>>('/admin/demo-requests/stats'),
  getDemoRequest: (id: string) =>
    api.get<ApiResponse<import('@/types').DemoRequest>>(`/admin/demo-requests/${id}`),
  updateDemoRequest: (
    id: string,
    data: Partial<{
      status: import('@/types').DemoRequestStatus;
      notes: string | null;
      assignedTo: string | null;
      demoScheduledAt: string | null;
    }>,
  ) => api.patch<ApiResponse<import('@/types').DemoRequest>>(`/admin/demo-requests/${id}`, data),
};
