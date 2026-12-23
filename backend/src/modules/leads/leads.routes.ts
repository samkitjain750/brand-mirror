import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { createExhibitionLead, markLeadWhatsAppSent } from './leads.controller.js';

const router = Router();

const leadSubmitLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many lead submissions. Try again later.' },
});

router.post('/exhibition', leadSubmitLimiter, createExhibitionLead);
router.post('/exhibition/:id/whatsapp-sent', leadSubmitLimiter, markLeadWhatsAppSent);

export default router;
