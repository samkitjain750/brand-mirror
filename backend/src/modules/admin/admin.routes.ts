import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { authorizePlatformRead, authorizePlatformWrite } from '../../middleware/platformAuth.js';
import {
  createAdminManufacturer,
  getAdminDashboard,
  getAdminDemoRequest,
  getAdminDemoRequestStats,
  getAdminLead,
  getAdminLeadStats,
  getAdminManufacturer,
  listAdminDemoRequests,
  listAdminLeads,
  listAdminManufacturers,
  listAdminRetailers,
  resetAdminManufacturerPassword,
  updateAdminDemoRequest,
  updateAdminManufacturer,
} from './admin.controller.js';

const router = Router();

router.use(authenticate);
router.use(authorizePlatformRead);

router.get('/dashboard', getAdminDashboard);
router.get('/manufacturers', listAdminManufacturers);
router.get('/manufacturers/:id', getAdminManufacturer);
router.get('/retailers', listAdminRetailers);
router.get('/leads', listAdminLeads);
router.get('/leads/stats', getAdminLeadStats);
router.get('/leads/:id', getAdminLead);
router.get('/demo-requests', listAdminDemoRequests);
router.get('/demo-requests/stats', getAdminDemoRequestStats);
router.get('/demo-requests/:id', getAdminDemoRequest);

router.post('/manufacturers', authorizePlatformWrite, createAdminManufacturer);
router.patch('/manufacturers/:id', authorizePlatformWrite, updateAdminManufacturer);
router.post('/manufacturers/:id/reset-password', authorizePlatformWrite, resetAdminManufacturerPassword);
router.patch('/demo-requests/:id', authorizePlatformWrite, updateAdminDemoRequest);

export default router;
