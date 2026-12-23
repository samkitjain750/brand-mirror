-- Apply with: npm run db:schema
-- Requires database already created: CREATE DATABASE mirror

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(36) PRIMARY KEY,
  username VARCHAR(191) NOT NULL UNIQUE,
  email VARCHAR(191) UNIQUE,
  emailVerified BOOLEAN NOT NULL DEFAULT FALSE,
  emailVerifiedAt DATETIME(3) NULL,
  verificationCode VARCHAR(6) NULL,
  verificationExpiry DATETIME(3) NULL,
  verificationAttempts INT NOT NULL DEFAULT 0,
  verificationLastSentAt DATETIME(3) NULL,
  resetCode VARCHAR(6) NULL,
  resetExpiry DATETIME(3) NULL,
  resetAttempts INT NOT NULL DEFAULT 0,
  resetRequestCount INT NOT NULL DEFAULT 0,
  resetRequestWindowStart DATETIME(3) NULL,
  resetLastSentAt DATETIME(3) NULL,
  passwordUpdatedAt DATETIME(3) NULL,
  passwordHash VARCHAR(191) NOT NULL,
  role ENUM('SUPER_ADMIN', 'ADMIN', 'SUPPORT', 'MANUFACTURER', 'RETAILER') NOT NULL,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS password_reset_logs (
  id VARCHAR(36) PRIMARY KEY,
  userId VARCHAR(36) NOT NULL,
  email VARCHAR(191) NOT NULL,
  action ENUM('REQUEST', 'VERIFY_FAILED', 'VERIFY_SUCCESS', 'RESET_SUCCESS') NOT NULL,
  ipAddress VARCHAR(64) NULL,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id VARCHAR(36) PRIMARY KEY,
  token VARCHAR(512) NOT NULL UNIQUE,
  userId VARCHAR(36) NOT NULL,
  expiresAt DATETIME(3) NOT NULL,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS manufacturers (
  id VARCHAR(36) PRIMARY KEY,
  userId VARCHAR(36) NOT NULL UNIQUE,
  companyName VARCHAR(191) NOT NULL,
  logo VARCHAR(191),
  address TEXT,
  addressLine1 VARCHAR(191) NULL,
  city VARCHAR(100) NULL,
  state VARCHAR(100) NULL,
  pincode VARCHAR(20) NULL,
  phone VARCHAR(191),
  contactName VARCHAR(191) NULL,
  contactEmail VARCHAR(191) NULL,
  status ENUM('ACTIVE', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
  plan ENUM('STARTER', 'PROFESSIONAL', 'ENTERPRISE') NOT NULL DEFAULT 'STARTER',
  maxRetailers INT NULL,
  maxTemplates INT NULL,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS manufacturer_logos (
  id VARCHAR(36) PRIMARY KEY,
  manufacturerId VARCHAR(36) NOT NULL,
  name VARCHAR(191) NOT NULL,
  url VARCHAR(191) NOT NULL,
  isPrimary BOOLEAN NOT NULL DEFAULT FALSE,
  sortOrder INT NOT NULL DEFAULT 0,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  FOREIGN KEY (manufacturerId) REFERENCES manufacturers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS retailers (
  id VARCHAR(36) PRIMARY KEY,
  userId VARCHAR(36) NOT NULL UNIQUE,
  manufacturerId VARCHAR(36) NOT NULL,
  storeName VARCHAR(191) NOT NULL,
  retailerName VARCHAR(191) NULL,
  logo VARCHAR(191),
  address TEXT,
  addressLine1 VARCHAR(191) NULL,
  city VARCHAR(100) NULL,
  state VARCHAR(100) NULL,
  pincode VARCHAR(20) NULL,
  phone VARCHAR(191),
  status ENUM('ACTIVE', 'HOLD', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (manufacturerId) REFERENCES manufacturers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS templates (
  id VARCHAR(36) PRIMARY KEY,
  manufacturerId VARCHAR(36) NOT NULL,
  name VARCHAR(191) NOT NULL,
  caption TEXT,
  backgroundImage VARCHAR(191),
  visibility ENUM('PUBLIC', 'PRIVATE') NOT NULL DEFAULT 'PUBLIC',
  publishScope ENUM('ALL', 'GROUPS') NOT NULL DEFAULT 'ALL',
  editorJson JSON NOT NULL,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX templates_manufacturerId_updatedAt (manufacturerId, updatedAt DESC),
  FOREIGN KEY (manufacturerId) REFERENCES manufacturers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS retailer_groups (
  id VARCHAR(36) PRIMARY KEY,
  manufacturerId VARCHAR(36) NOT NULL,
  name VARCHAR(191) NOT NULL,
  color VARCHAR(191),
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY retailer_groups_manufacturerId_name (manufacturerId, name),
  FOREIGN KEY (manufacturerId) REFERENCES manufacturers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS retailer_group_members (
  id VARCHAR(36) PRIMARY KEY,
  groupId VARCHAR(36) NOT NULL,
  retailerId VARCHAR(36) NOT NULL,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY retailer_group_members_groupId_retailerId (groupId, retailerId),
  FOREIGN KEY (groupId) REFERENCES retailer_groups(id) ON DELETE CASCADE,
  FOREIGN KEY (retailerId) REFERENCES retailers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS template_group_targets (
  id VARCHAR(36) PRIMARY KEY,
  templateId VARCHAR(36) NOT NULL,
  groupId VARCHAR(36) NOT NULL,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY template_group_targets_templateId_groupId (templateId, groupId),
  FOREIGN KEY (templateId) REFERENCES templates(id) ON DELETE CASCADE,
  FOREIGN KEY (groupId) REFERENCES retailer_groups(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS asset_shares (
  id VARCHAR(36) PRIMARY KEY,
  templateId VARCHAR(36) NOT NULL,
  retailerId VARCHAR(36) NOT NULL,
  downloads INT NOT NULL DEFAULT 0,
  shares INT NOT NULL DEFAULT 0,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY asset_shares_templateId_retailerId (templateId, retailerId),
  FOREIGN KEY (templateId) REFERENCES templates(id) ON DELETE CASCADE,
  FOREIGN KEY (retailerId) REFERENCES retailers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS asset_activity_events (
  id VARCHAR(191) PRIMARY KEY,
  templateId VARCHAR(191) NOT NULL,
  retailerId VARCHAR(191) NOT NULL,
  eventType ENUM('download', 'share') NOT NULL,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX asset_activity_events_templateId_createdAt (templateId, createdAt),
  INDEX asset_activity_events_retailerId_createdAt (retailerId, createdAt),
  INDEX asset_activity_events_createdAt (createdAt),
  FOREIGN KEY (templateId) REFERENCES templates(id) ON DELETE CASCADE,
  FOREIGN KEY (retailerId) REFERENCES retailers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id VARCHAR(36) PRIMARY KEY,
  actorUserId VARCHAR(36) NULL,
  actorUsername VARCHAR(191) NULL,
  action VARCHAR(64) NOT NULL,
  entityType VARCHAR(64) NULL,
  entityId VARCHAR(36) NULL,
  metadata JSON NULL,
  ipAddress VARCHAR(64) NULL,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX audit_logs_createdAt (createdAt),
  INDEX audit_logs_action (action),
  FOREIGN KEY (actorUserId) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS exhibition_leads (
  id VARCHAR(36) PRIMARY KEY,
  firstName VARCHAR(191) NULL,
  lastName VARCHAR(191) NULL,
  designation VARCHAR(191) NULL,
  companyName VARCHAR(191) NOT NULL,
  mobileNumber VARCHAR(32) NULL,
  whatsappNumber VARCHAR(32) NULL,
  email VARCHAR(191) NULL,
  website VARCHAR(512) NULL,
  instagramHandle VARCHAR(191) NULL,
  address TEXT NULL,
  city VARCHAR(100) NULL,
  state VARCHAR(100) NULL,
  country VARCHAR(100) NULL,
  businessType VARCHAR(64) NULL,
  productCategory VARCHAR(255) NULL,
  retailerNetworkSize VARCHAR(32) NULL,
  multiCityDealers ENUM('Yes', 'No') NULL,
  statesServed VARCHAR(191) NULL,
  marketingCreativesFrequency VARCHAR(32) NULL,
  wantsPersonalizedCreatives ENUM('Yes', 'No', 'Maybe') NULL,
  sendsFestivalCreatives ENUM('Yes', 'No') NULL,
  hasMarketingTeam ENUM('Yes', 'No') NULL,
  marketingTeamSize VARCHAR(32) NULL,
  wantsDemo ENUM('Yes', 'No') NULL,
  immediateRequirement ENUM('Yes', 'No') NULL,
  score INT NOT NULL DEFAULT 0,
  tier ENUM('hot', 'warm', 'cold') NOT NULL DEFAULT 'cold',
  whatsappSentAt DATETIME(3) NULL,
  source VARCHAR(64) NOT NULL DEFAULT 'exhibition_scan',
  rawOcrText TEXT NULL,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX exhibition_leads_tier (tier),
  INDEX exhibition_leads_createdAt (createdAt),
  INDEX exhibition_leads_companyName (companyName)
);

CREATE TABLE IF NOT EXISTS demo_requests (
  id VARCHAR(36) PRIMARY KEY,
  companyName VARCHAR(191) NOT NULL,
  contactPerson VARCHAR(191) NOT NULL,
  email VARCHAR(191) NOT NULL,
  phone VARCHAR(32) NOT NULL,
  businessType VARCHAR(64) NOT NULL,
  industry VARCHAR(64) NULL,
  retailerCount VARCHAR(32) NULL,
  state VARCHAR(100) NOT NULL,
  city VARCHAR(100) NOT NULL,
  message TEXT NULL,
  status ENUM('new', 'contacted', 'demo_scheduled', 'converted', 'closed') NOT NULL DEFAULT 'new',
  notes TEXT NULL,
  assignedTo VARCHAR(191) NULL,
  demoScheduledAt DATETIME(3) NULL,
  contactedAt DATETIME(3) NULL,
  convertedAt DATETIME(3) NULL,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX demo_requests_status (status),
  INDEX demo_requests_createdAt (createdAt),
  INDEX demo_requests_companyName (companyName)
);
