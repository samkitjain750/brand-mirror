import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate, authorize } from '../../middleware/auth.js';
import { Role } from '../../db/enums.js';
import {
  getEmailSecurityStatus,
  requestEmailVerification,
  requestPasswordReset,
  resendEmailVerification,
  resetPasswordWithCode,
  verifyEmailCode,
} from './security.controller.js';

const router = Router();

const authSensitiveLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please try again later.' },
});

router.post('/forgot-password/request', authSensitiveLimiter, requestPasswordReset);
router.post('/forgot-password/reset', authSensitiveLimiter, resetPasswordWithCode);

router.use(authenticate, authorize(Role.RETAILER));

router.get('/email', getEmailSecurityStatus);
router.post('/email/request', authSensitiveLimiter, requestEmailVerification);
router.post('/email/resend', authSensitiveLimiter, resendEmailVerification);
router.post('/email/verify', authSensitiveLimiter, verifyEmailCode);

export default router;
