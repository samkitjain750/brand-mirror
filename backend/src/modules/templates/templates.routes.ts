import { Router } from 'express';
import { Role } from '../../db/enums.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import {
  createTemplate,
  deleteTemplate,
  getDefaultEditor,
  getTemplate,
  getTemplatePreview,
  getTemplates,
  publishTemplate,
  updateTemplate,
} from './templates.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', getTemplates);
router.get('/editor/default', getDefaultEditor);
router.get('/:id', getTemplate);
router.get('/:id/preview', getTemplatePreview);

router.post('/', authorize(Role.MANUFACTURER, Role.ADMIN), createTemplate);
router.put('/:id', authorize(Role.MANUFACTURER, Role.ADMIN), updateTemplate);
router.delete('/:id', authorize(Role.MANUFACTURER, Role.ADMIN), deleteTemplate);
router.post('/:id/publish', authorize(Role.MANUFACTURER, Role.ADMIN), publishTemplate);

export default router;
