import { Response } from 'express';
import { TemplateVisibility } from '../../db/enums.js';
import { asyncHandler } from '../../utils/errorHandler.js';
import { AuthenticatedRequest } from '../../types/index.js';
import { paramId } from '../../utils/params.js';
import { templatesService } from './templates.service.js';
import { createTemplateSchema, publishTemplateSchema, updateTemplateSchema } from './templates.validation.js';

export const getTemplates = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const templates = await templatesService.findAll(req.user!);
  res.json({ success: true, data: templates });
});

export const getTemplate = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const template = await templatesService.findById(req.user!, paramId(req.params.id));
  res.json({ success: true, data: template });
});

export const getTemplatePreview = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const preview = await templatesService.getPreviewData(req.user!, paramId(req.params.id));
  res.json({ success: true, data: preview });
});

export const getDefaultEditor = asyncHandler(async (_req, res) => {
  res.json({ success: true, data: templatesService.getDefaultEditorJson() });
});

export const createTemplate = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const data = createTemplateSchema.parse(req.body);
  const template = await templatesService.create(req.user!, data);
  res.status(201).json({ success: true, data: template });
});

export const updateTemplate = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const data = updateTemplateSchema.parse(req.body);
  const template = await templatesService.update(req.user!, paramId(req.params.id), data);
  res.json({ success: true, data: template });
});

export const deleteTemplate = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  await templatesService.delete(req.user!, paramId(req.params.id));
  res.json({ success: true, message: 'Template deleted' });
});

export const publishTemplate = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { visibility, groupIds } = publishTemplateSchema.parse(req.body);
  const template = await templatesService.publish(
    req.user!,
    paramId(req.params.id),
    visibility as TemplateVisibility,
    groupIds ?? [],
  );
  res.json({ success: true, data: template });
});
