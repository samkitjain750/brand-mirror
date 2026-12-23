import { Response } from 'express';
import { asyncHandler } from '../../utils/errorHandler.js';
import { AuthenticatedRequest } from '../../types/index.js';
import { emailContextFromRequest } from '../../emails/requestContext.js';
import { securityService } from './security.service.js';
import {
  emailBodySchema,
  forgotPasswordRequestSchema,
  forgotPasswordResetSchema,
  verifyEmailCodeSchema,
} from './security.validation.js';

export const getEmailSecurityStatus = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const data = await securityService.getEmailSecurityStatus(req.user!.userId);
  res.json({ success: true, data });
});

export const requestEmailVerification = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const { email } = emailBodySchema.parse(req.body);
    const data = await securityService.requestEmailVerification(
      req.user!,
      email,
      emailContextFromRequest(req),
    );
    res.json({ success: true, data });
  },
);

export const resendEmailVerification = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = await securityService.resendEmailVerification(
      req.user!,
      emailContextFromRequest(req),
    );
    res.json({ success: true, data });
  },
);

export const verifyEmailCode = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { code } = verifyEmailCodeSchema.parse(req.body);
  const data = await securityService.verifyEmailCode(req.user!, code);
  res.json({ success: true, data });
});

export const requestPasswordReset = asyncHandler(async (req, res) => {
  const { email } = forgotPasswordRequestSchema.parse(req.body);
  const data = await securityService.requestPasswordReset(email, emailContextFromRequest(req));
  res.json({ success: true, data });
});

export const resetPasswordWithCode = asyncHandler(async (req, res) => {
  const body = forgotPasswordResetSchema.parse(req.body);
  const data = await securityService.resetPasswordWithCode(
    body.email,
    body.code,
    body.password,
    body.confirmPassword,
    req.ip,
  );
  res.json({ success: true, data });
});
