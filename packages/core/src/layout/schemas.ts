import { z } from 'zod'

const positionSchema = z.union([
  z.number(),
  z.string().regex(/^\d+(\.\d+)?%$/),
  z.enum(['center', 'start', 'end']),
])

const paddingSchema = z.union([
  z.number(),
  z.object({
    top: z.number().optional(),
    right: z.number().optional(),
    bottom: z.number().optional(),
    left: z.number().optional(),
  }),
])

const layoutConstraintsSchema = z.object({
  x: positionSchema.optional(),
  y: positionSchema.optional(),
  width: z.union([z.number(), z.string().regex(/^\d+(\.\d+)?%$/)]).optional(),
  height: z.union([z.number(), z.string().regex(/^\d+(\.\d+)?%$/)]).optional(),
  anchor: z.enum([
    'top-left', 'top-center', 'top-right',
    'center-left', 'center', 'center-right',
    'bottom-left', 'bottom-center', 'bottom-right',
  ]).optional(),
  padding: paddingSchema.optional(),
  margin: paddingSchema.optional(),
}).optional()

const textStyleSchema = z.object({
  family: z.string().optional(),
  size: z.number().optional(),
  weight: z.enum(['normal', 'bold', 'light']).optional(),
  color: z.string().optional(),
  align: z.enum(['left', 'center', 'right']).optional(),
  lineHeight: z.number().optional(),
  opacity: z.number().min(0).max(1).optional(),
  maxLines: z.number().optional(),
}).optional()

export const textElementSchema = z.object({
  type: z.literal('text'),
  content: z.string(),
  style: textStyleSchema,
  layout: layoutConstraintsSchema,
})

export const imageElementSchema = z.object({
  type: z.literal('image'),
  src: z.string(),
  fit: z.enum(['cover', 'contain', 'fill', 'none']).optional(),
  opacity: z.number().min(0).max(1).optional(),
  borderRadius: z.number().optional(),
  layout: layoutConstraintsSchema,
})

export const shapeElementSchema = z.object({
  type: z.literal('shape'),
  shape: z.enum(['rect', 'circle', 'line']),
  fill: z.string().optional(),
  stroke: z.string().optional(),
  strokeWidth: z.number().optional(),
  opacity: z.number().min(0).max(1).optional(),
  borderRadius: z.number().optional(),
  layout: layoutConstraintsSchema,
})

// Use z.lazy for the recursive container type
export const layoutElementSchema: z.ZodType = z.discriminatedUnion('type', [
  textElementSchema,
  imageElementSchema,
  shapeElementSchema,
  z.object({
    type: z.literal('container'),
    elements: z.lazy(() => z.array(layoutElementSchema)),
    direction: z.enum(['row', 'column']).optional(),
    gap: z.number().optional(),
    layout: layoutConstraintsSchema,
  }),
])

const backgroundSchema = z.object({
  color: z.string().optional(),
  gradient: z.object({
    type: z.enum(['linear', 'radial']),
    angle: z.number().optional(),
    stops: z.array(z.object({
      offset: z.number(),
      color: z.string(),
      opacity: z.number().optional(),
    })),
  }).optional(),
  image: z.object({
    src: z.string(),
    fit: z.enum(['cover', 'contain', 'fill']).optional(),
    opacity: z.number().min(0).max(1).optional(),
  }).optional(),
}).optional()

export const frameSchema = z.object({
  elements: z.array(layoutElementSchema),
  background: backgroundSchema,
  width: z.number().optional(),
  height: z.number().optional(),
})

export const contentSpecSchema = z.object({
  type: z.string(),
  platform: z.string().optional(),
  frames: z.array(frameSchema).min(1),
  caption: z.string().optional(),
  hashtags: z.array(z.string()).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
})
