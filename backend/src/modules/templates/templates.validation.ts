import { z } from 'zod';

const finiteNumber = z.coerce
  .number()
  .refine((value) => Number.isFinite(value), { message: 'Expected a finite number' });

const placeholderSchema = z.object({
  id: z.string(),
  type: z.enum(['MFG_LOGO', 'RET_LOGO', 'MFG_ADDRESS', 'RET_ADDRESS', 'TEXT', 'IMAGE', 'SHAPE']),
  x: finiteNumber,
  y: finiteNumber,
  width: finiteNumber,
  height: finiteNumber,
  text: z.string().optional(),
  name: z.string().optional(),
  rotation: finiteNumber.optional(),
  groupId: z.string().optional(),
  styles: z.record(z.unknown()).optional(),
});

const layerMetaSchema = z.record(
  z.object({
    locked: z.boolean().nullish().optional(),
    hidden: z.boolean().nullish().optional(),
  }),
);

const extensionFillSchema = z.object({
  type: z.enum(['color', 'gradient', 'image']),
  color: z.string().optional(),
  gradient: z
    .object({
      type: z.enum(['linear', 'radial']),
      angle: finiteNumber.optional(),
      stops: z.array(z.object({ offset: finiteNumber, color: z.string() })),
    })
    .optional(),
  imageUrl: z.string().optional(),
  imageFit: z.enum(['cover', 'contain', 'fill']).optional(),
});

const canvasSideExtensionSchema = z.object({
  size: finiteNumber,
  fill: extensionFillSchema,
});

const canvasExtensionsSchema = z
  .object({
    top: canvasSideExtensionSchema.optional(),
    right: canvasSideExtensionSchema.optional(),
    bottom: canvasSideExtensionSchema.optional(),
    left: canvasSideExtensionSchema.optional(),
  })
  .optional();

export const editorJsonSchema = z.object({
  canvasWidth: finiteNumber.default(600),
  canvasHeight: finiteNumber.default(600),
  backgroundType: z.enum(['image', 'gif', 'video']).optional(),
  backgroundPoster: z.string().optional(),
  placeholders: z.array(placeholderSchema),
  layerMeta: layerMetaSchema.optional(),
  snapToGrid: z.boolean().optional(),
  gridSize: z.union([z.literal(8), z.literal(16), z.literal(24)]).optional(),
  extensions: canvasExtensionsSchema,
  canvasBackgroundColor: z.string().optional(),
});

const optionalString = z
  .string()
  .nullish()
  .optional()
  .transform((value) => value ?? undefined);

export const createTemplateSchema = z.object({
  name: z.string().trim().min(1, 'Template name is required'),
  caption: optionalString,
  backgroundImage: optionalString,
  visibility: z.enum(['PUBLIC', 'PRIVATE']).default('PUBLIC'),
  editorJson: editorJsonSchema,
});

export const updateTemplateSchema = createTemplateSchema.partial();

export const publishTemplateSchema = z.object({
  visibility: z.enum(['PUBLIC', 'PRIVATE']).default('PUBLIC'),
  groupIds: z.array(z.string()).optional(),
});
