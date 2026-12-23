import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { getDashboardStats, getManufacturerAnalytics, getProfile, updateProfile, getAnalyticsRetailersList, getAnalyticsCampaignsList, getAnalyticsCampaignPerformanceList } from './profile.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', getProfile);
router.put('/', updateProfile);
router.get('/dashboard', getDashboardStats);
router.get('/analytics', getManufacturerAnalytics);
router.get('/analytics/retailers', getAnalyticsRetailersList);
router.get('/analytics/campaigns', getAnalyticsCampaignsList);
router.get('/analytics/campaign-performance', getAnalyticsCampaignPerformanceList);

export default router;
