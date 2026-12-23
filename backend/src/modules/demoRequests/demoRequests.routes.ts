import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { createDemoRequest } from './demoRequests.controller.js';

const router = Router();

const submitLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many demo requests. Try again later.' },
});

router.post('/', submitLimiter, createDemoRequest);

export default router;
