export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'SUPPORT' | 'MANUFACTURER' | 'RETAILER';

export type ManufacturerStatus = 'ACTIVE' | 'SUSPENDED';
export type ManufacturerPlan = 'STARTER' | 'PROFESSIONAL' | 'ENTERPRISE';

export const PLATFORM_ROLES: Role[] = ['SUPER_ADMIN', 'ADMIN', 'SUPPORT'];

export function isPlatformRole(role: Role) {
  return PLATFORM_ROLES.includes(role);
}

export function canPlatformWrite(role: Role) {
  return role === 'SUPER_ADMIN' || role === 'ADMIN';
}

export type PlaceholderType =
  | 'MFG_LOGO'
  | 'RET_LOGO'
  | 'MFG_ADDRESS'
  | 'RET_ADDRESS'
  | 'TEXT'
  | 'IMAGE'
  | 'SHAPE';

export type ShapeKind = 'rectangle' | 'ellipse' | 'line';

export interface LayerMeta {
  locked?: boolean;
  hidden?: boolean;
}

export interface PlaceholderTextShadow {
  enabled: boolean;
  offsetX?: number;
  offsetY?: number;
  blur?: number;
  color?: string;
}

export interface PlaceholderStyles {
  fontSize?: number | string;
  color?: string;
  /** Solid or gradient fill for text layers. */
  textFill?: ExtensionFill;
  textShadow?: PlaceholderTextShadow;
  fontWeight?: string;
  fontStyle?: string;
  textDecoration?: string;
  textTransform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
  fontFamily?: string;
  letterSpacing?: number;
  lineHeight?: number | string;
  align?: 'left' | 'center' | 'right';
  size?: 'square' | 'landscape';
  objectFit?: 'contain' | 'cover' | 'fill';
  /** 0–100 */
  opacity?: number;
  /** Pin a specific uploaded brand logo on MFG_LOGO placeholders */
  brandLogoId?: string;
  imageUrl?: string;
  autoScale?: boolean;
  minFontSize?: number;
  maxFontSize?: number;
  shapeKind?: ShapeKind;
  fillColor?: string;
  /** Solid, gradient, or image fill for rectangle / ellipse shapes; color or gradient for lines. */
  shapeFill?: ExtensionFill;
  strokeColor?: string;
  strokeWidth?: number;
  cornerRadius?: number;
}

export interface EditorPlaceholder {
  id: string;
  type: PlaceholderType;
  x: number;
  y: number;
  width: number;
  height: number;
  text?: string;
  name?: string;
  rotation?: number;
  groupId?: string;
  styles?: PlaceholderStyles;
}

export type BackgroundMediaType = 'image' | 'gif' | 'video';

export type CanvasExtensionSide = 'top' | 'right' | 'bottom' | 'left';

export type ExtensionFillType = 'color' | 'gradient' | 'image';

export interface GradientStop {
  offset: number;
  color: string;
}

export interface ExtensionGradient {
  type: 'linear' | 'radial';
  angle?: number;
  stops: GradientStop[];
}

export interface ExtensionFill {
  type: ExtensionFillType;
  color?: string;
  gradient?: ExtensionGradient;
  imageUrl?: string;
  imageFit?: 'cover' | 'contain' | 'fill';
}

export interface CanvasSideExtension {
  size: number;
  fill: ExtensionFill;
}

export type CanvasExtensions = Partial<Record<CanvasExtensionSide, CanvasSideExtension>>;

export interface EditorJson {
  canvasWidth: number;
  canvasHeight: number;
  backgroundType?: BackgroundMediaType;
  /** Server-generated JPEG poster for video backgrounds (gallery thumbnails). */
  backgroundPoster?: string;
  placeholders: EditorPlaceholder[];
  layerMeta?: Record<string, LayerMeta>;
  snapToGrid?: boolean;
  gridSize?: 8 | 16 | 24;
  /** Extra canvas area on each side (for variables, colored bands, etc.) */
  extensions?: CanvasExtensions;
  /** Fill behind content + extensions when no band image covers it */
  canvasBackgroundColor?: string;
}

export interface BackgroundUploadResult {
  url: string;
  width: number;
  height: number;
  mediaType: BackgroundMediaType;
  posterUrl?: string;
}

export const LOGO_SIZE_PRESETS = {
  square: { width: 15, height: 15, size: 'square' as const },
  landscape: { width: 20, height: 10, size: 'landscape' as const },
} as const;

export type EmailVerificationStatus = 'NOT_ADDED' | 'PENDING' | 'VERIFIED';

export interface User {
  id: string;
  username: string;
  email: string | null;
  emailVerified?: boolean;
  emailVerifiedAt?: string | null;
  emailVerificationStatus?: EmailVerificationStatus;
  role: Role;
  manufacturer?: Manufacturer | null;
  retailer?: Retailer | null;
}

export interface EmailSecurityStatus {
  email: string | null;
  status: EmailVerificationStatus;
  emailVerified: boolean;
  emailVerifiedAt: string | null;
  resendAvailableAt: string | null;
}

export interface BrandLogo {
  id: string;
  name: string;
  url: string;
  isPrimary: boolean;
}

export interface StructuredAddressFields {
  addressLine1?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  /** Legacy combined address string */
  address?: string | null;
}

export interface Manufacturer extends StructuredAddressFields {
  id: string;
  userId: string;
  companyName: string;
  logo?: string | null;
  phone?: string | null;
  logos?: BrandLogo[];
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface Retailer extends StructuredAddressFields {
  id: string;
  userId: string;
  manufacturerId: string;
  storeName: string;
  retailerName?: string | null;
  logo?: string | null;
  phone?: string | null;
  status: 'ACTIVE' | 'HOLD' | 'INACTIVE';
  downloads?: number;
  shares?: number;
  templatesShared?: number;
  lastActivityAt?: string | null;
  user?: { id: string; username: string; email: string | null };
  manufacturer?: Manufacturer;
  groupMemberships?: { group: RetailerGroup }[];
}

export interface RetailerGroup {
  id: string;
  manufacturerId: string;
  name: string;
  color?: string | null;
  members?: { retailerId: string; retailer?: Pick<Retailer, 'id' | 'storeName' | 'status'> }[];
}

export interface Template {
  id: string;
  manufacturerId: string;
  name: string;
  caption?: string | null;
  backgroundImage?: string | null;
  visibility: 'PUBLIC' | 'PRIVATE';
  publishScope?: 'ALL' | 'GROUPS';
  targetGroups?: { group: RetailerGroup }[];
  editorJson: EditorJson;
  createdAt: string;
  updatedAt: string;
  manufacturer?: Pick<Manufacturer, 'companyName' | 'logo' | 'address'>;
}

/** Lightweight template row for gallery/list APIs (no full editorJson payload). */
export type TemplateListItem = Omit<Template, 'editorJson'> & {
  backgroundType?: BackgroundMediaType;
  backgroundPoster?: string;
};

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface ResolvedPreview {
  manufacturerLogo: string | null;
  manufacturerLogos?: BrandLogo[];
  manufacturerName: string;
  manufacturerAddress: string;
  manufacturerPhone: string;
  retailerLogo: string | null;
  retailerName: string;
  storeName: string;
  retailerAddress: string;
  retailerPhone: string;
}

export interface TemplatePreviewData {
  template: Template;
  editorJson: EditorJson;
  resolved: ResolvedPreview;
}

export interface DashboardStats {
  activeRetailers?: number;
  liveTemplates?: number;
  totalTemplates?: number;
  totalDownloads?: number;
  totalShares?: number;
  status?: string;
  availableTemplates?: number;
  newTemplatesThisWeek?: number;
  templatesDownloaded?: number;
  templatesShared?: number;
  lastActivityAt?: string | null;
}

export interface ManufacturerAnalytics {
  range: { start: string; end: string; days: number };
  kpis: {
    downloads: { value: number; growth: number };
    shares: { value: number; growth: number };
    activeRetailers: { value: number; growth: number };
    campaignReach: { value: number; growth: number };
  };
  trends: Array<{ date: string; downloads: number; shares: number }>;
  funnel: {
    templatesPublished: number;
    retailersAssigned: number;
    downloads: number;
    shares: number;
    conversions: {
      downloadsFromAssigned: number;
      sharesFromDownloads: number;
    };
  };
  topRetailers: Array<{ rank: number; id?: string; name: string; downloads: number; shares: number; engagementScore: number }>;
  topCampaigns: Array<{ rank: number; id?: string; name: string; downloads: number; shares: number; reach: number; retailers: number }>;
  heatmap: Array<{ retailer: string; day: string; value: number }>;
  timeline: Array<{ time: string; message: string; type: string }>;
  campaignTable: Array<{
    id?: string;
    campaign: string;
    downloads: number;
    shares: number;
    retailers: number;
    engagement: number;
    createdAt?: string;
  }>;
  insights: string[];
}

export interface AnalyticsRange {
  start: string;
  end: string;
  days: number;
}

export interface AnalyticsRetailersList {
  range: AnalyticsRange;
  retailers: Array<{ rank: number; id: string; name: string; downloads: number; shares: number; engagementScore: number }>;
}

export interface RetailerAnalytics {
  retailer: Retailer;
  totals: {
    downloads: number;
    shares: number;
    conversion: number;
    engagementScore: number;
  };
  monthly: Array<{
    month: string;
    downloads: number;
    shares: number;
  }>;
}

export interface PlatformDashboardStats {
  manufacturers: number;
  retailers: number;
  activeTemplates: number;
  activeCampaigns: number;
  assetsStored: number;
  downloadsThisMonth: number;
  totalDownloads: number;
}

export interface AdminDashboardData {
  stats: PlatformDashboardStats;
  recentActivity: Array<{
    id: string;
    action: string;
    actorUsername: string | null;
    entityType: string | null;
    entityId: string | null;
    createdAt: string;
  }>;
  downloadsByMonth: Array<{ month: string; downloads: number }>;
  topManufacturers: Array<{ manufacturerId: string; companyName: string; downloads: number }>;
}

export interface AdminManufacturerListItem {
  id: string;
  userId: string;
  companyName: string;
  contactName: string | null;
  contactEmail: string | null;
  phone: string | null;
  status: ManufacturerStatus;
  plan: ManufacturerPlan;
  maxRetailers: number | null;
  maxTemplates: number | null;
  username: string;
  email: string | null;
  retailerCount: number;
  templateCount: number;
  downloadCount: number;
  createdAt: string;
}

export interface AdminManufacturerDetail extends AdminManufacturerListItem {
  logo: string | null;
  city: string | null;
  state: string | null;
  stats: {
    retailers: number;
    templates: number;
    downloads: number;
    shares: number;
  };
}

export interface AdminRetailerListItem {
  id: string;
  storeName: string;
  retailerName: string | null;
  city: string | null;
  state: string | null;
  status: string;
  manufacturerId: string;
  manufacturerName: string;
  createdAt: string;
}

export type LeadTier = 'hot' | 'warm' | 'cold';

export interface ExhibitionLead {
  id: string;
  firstName: string | null;
  lastName: string | null;
  designation: string | null;
  companyName: string;
  mobileNumber: string | null;
  whatsappNumber: string | null;
  email: string | null;
  website: string | null;
  instagramHandle: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  businessType: string | null;
  productCategory: string | null;
  retailerNetworkSize: string | null;
  multiCityDealers: 'Yes' | 'No' | null;
  statesServed: string | null;
  marketingCreativesFrequency: string | null;
  wantsPersonalizedCreatives: 'Yes' | 'No' | 'Maybe' | null;
  sendsFestivalCreatives: 'Yes' | 'No' | null;
  hasMarketingTeam: 'Yes' | 'No' | null;
  marketingTeamSize: string | null;
  wantsDemo: 'Yes' | 'No' | null;
  immediateRequirement: 'Yes' | 'No' | null;
  score: number;
  tier: LeadTier;
  whatsappSentAt: string | null;
  source: string;
  createdAt: string;
  updatedAt: string;
}

export type DemoRequestStatus = 'new' | 'contacted' | 'demo_scheduled' | 'converted' | 'closed';

export interface DemoRequest {
  id: string;
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  businessType: string;
  industry: string | null;
  retailerCount: string | null;
  state: string;
  city: string;
  message: string | null;
  status: DemoRequestStatus;
  notes: string | null;
  assignedTo: string | null;
  demoScheduledAt: string | null;
  contactedAt: string | null;
  convertedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DemoRequestStats {
  new: number;
  contacted: number;
  demo_scheduled: number;
  converted: number;
  closed: number;
  total: number;
}

export const DEFAULT_EDITOR_JSON: EditorJson = {
  canvasWidth: 600,
  canvasHeight: 600,
  placeholders: [],
};
