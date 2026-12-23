import { Router } from 'express';
import { Role } from '../../db/enums.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import {
  assignRetailerGroups,
  createRetailer,
  createRetailerGroup,
  deleteRetailer,
  deleteRetailerGroup,
  getRetailerAnalytics,
  getRetailerEmailAvailability,
  getRetailerGroups,
  getRetailerPhoneAvailability,
  getRetailerUsernameAvailability,
  getRetailers,
  resetRetailerPassword,
  updateRetailer,
  updateRetailerGroup,
} from './retailers.controller.js';

const router = Router();

router.use(authenticate, authorize(Role.MANUFACTURER, Role.ADMIN));

router.get('/', getRetailers);
router.get('/groups', getRetailerGroups);
router.get('/username-availability', getRetailerUsernameAvailability);
router.get('/email-availability', getRetailerEmailAvailability);
router.get('/phone-availability', getRetailerPhoneAvailability);
router.get('/:id/analytics', getRetailerAnalytics);
router.post('/groups', createRetailerGroup);
router.put('/groups/:groupId', updateRetailerGroup);
router.delete('/groups/:groupId', deleteRetailerGroup);
router.post('/', createRetailer);
router.put('/:id/groups', assignRetailerGroups);
router.post('/:id/reset-password', resetRetailerPassword);
router.put('/:id', updateRetailer);
router.delete('/:id', deleteRetailer);

export default router;
