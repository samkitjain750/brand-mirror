import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import {
  extractCard,
  guestOutreachCardPreview,
  onboardRetailer,
  outreachCardPreview,
} from './scan.controller.js';

const cardUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Allowed: JPEG, PNG, WebP, GIF'));
  },
});

const onboardLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many onboarding requests. Try again later.' },
});

const router = Router();

router.post(
  '/extract',
  cardUpload.fields([
    { name: 'file', maxCount: 1 },
    { name: 'frontFile', maxCount: 1 },
    { name: 'backFile', maxCount: 1 },
  ]),
  extractCard,
);

router.post('/onboard-retailer', onboardLimiter, cardUpload.single('logo'), onboardRetailer);
router.post('/outreach-card/preview', onboardLimiter, guestOutreachCardPreview);
router.get('/outreach-card/:retailerId/preview', onboardLimiter, outreachCardPreview);

export default router;
