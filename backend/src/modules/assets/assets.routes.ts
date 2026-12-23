import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { upload } from '../../middleware/upload.js';
import {
  trackDownload,
  trackShare,
  uploadAsset,
  uploadBackground,
  uploadLogo,
  getBrandLogos,
  createBrandLogo,
  removeBrandLogo,
  markBrandLogoPrimary,
} from './assets.controller.js';

const router = Router();

router.use(authenticate);

router.get('/brand-logos', getBrandLogos);
router.post('/brand-logos', upload.single('file'), createBrandLogo);
router.delete('/brand-logos/:logoId', removeBrandLogo);
router.patch('/brand-logos/:logoId/primary', markBrandLogoPrimary);

router.post('/upload', upload.single('file'), uploadAsset);
router.post('/logo', upload.single('file'), uploadLogo);
router.post('/background', upload.single('file'), uploadBackground);
router.post('/:templateId/download', trackDownload);
router.post('/:templateId/share', trackShare);

export default router;
