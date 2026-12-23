export type EmailDeviceContext = {
  ipAddress?: string;
  userAgent?: string;
  requestedAt?: Date;
};

export type TransactionalEmailParams = {
  preheader: string;
  title: string;
  introHtml: string;
  codeLabel: string;
  code: string;
  expiryMinutes: number;
  securityWarning: string;
  footerNote?: string;
  context?: EmailDeviceContext;
};
