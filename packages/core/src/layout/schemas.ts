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

// --- Phase 1: Effects schemas ---

const dropShadowSchema = z.object({
  offsetX: z.number(),
  offsetY: z.number(),
  blur: z.number(),
  color: z.string(),
  spread: z.number().optional(),
}).optional()

const transformSchema = z.object({
  rotate: z.number().optional(),
  scale: z.union([z.number(), z.object({ x: z.number(), y: z.number() })]).optional(),
  skewX: z.number().optional(),
  skewY: z.number().optional(),
}).optional()

const blendModeSchema = z.enum([
  'normal', 'multiply', 'screen', 'overlay',
  'darken', 'lighten', 'color-dodge', 'color-burn',
  'hard-light', 'soft-light', 'difference', 'exclusion',
]).optional()

const elementEffectsSchema = z.object({
  dropShadow: dropShadowSchema,
  blur: z.number().optional(),
  blendMode: blendModeSchema,
  transform: transformSchema,
}).optional()

// --- Phase 2: Enhanced text schemas ---

const textStyleSchema = z.object({
  family: z.string().optional(),
  size: z.number().optional(),
  weight: z.enum(['normal', 'bold', 'light']).optional(),
  color: z.string().optional(),
  align: z.enum(['left', 'center', 'right']).optional(),
  lineHeight: z.number().optional(),
  opacity: z.number().min(0).max(1).optional(),
  maxLines: z.number().optional(),
  fontStyle: z.enum(['normal', 'italic']).optional(),
  letterSpacing: z.number().optional(),
  textDecoration: z.enum(['none', 'underline', 'line-through']).optional(),
  textTransform: z.enum(['none', 'uppercase', 'lowercase', 'capitalize']).optional(),
  textShadow: z.object({
    offsetX: z.number(),
    offsetY: z.number(),
    blur: z.number(),
    color: z.string(),
  }).optional(),
  textStroke: z.object({
    width: z.number(),
    color: z.string(),
  }).optional(),
}).optional()

export const textElementSchema = z.object({
  type: z.literal('text'),
  content: z.string(),
  style: textStyleSchema,
  layout: layoutConstraintsSchema,
  effects: elementEffectsSchema,
})

// --- Phase 3: Enhanced image schemas ---

const imageFiltersSchema = z.object({
  blur: z.number().optional(),
  grayscale: z.boolean().optional(),
  sepia: z.boolean().optional(),
  brightness: z.number().optional(),
  contrast: z.number().optional(),
  saturation: z.number().optional(),
  hue: z.number().optional(),
}).optional()

const smartCropSchema = z.object({
  focus: z.enum(['entropy', 'attention', 'center']).optional(),
}).optional()

export const imageElementSchema = z.object({
  type: z.literal('image'),
  src: z.string(),
  fit: z.enum(['cover', 'contain', 'fill', 'none']).optional(),
  opacity: z.number().min(0).max(1).optional(),
  borderRadius: z.number().optional(),
  layout: layoutConstraintsSchema,
  effects: elementEffectsSchema,
  filters: imageFiltersSchema,
  crop: smartCropSchema,
  tint: z.string().optional(),
  mask: z.string().optional(),
  blendMode: blendModeSchema,
})

// --- Phase 4: Advanced shape schemas ---

const gradientFillSchema = z.object({
  type: z.enum(['linear', 'radial']),
  angle: z.number().optional(),
  stops: z.array(z.object({
    offset: z.number(),
    color: z.string(),
    opacity: z.number().optional(),
  })),
})

export const shapeElementSchema = z.object({
  type: z.literal('shape'),
  shape: z.enum(['rect', 'circle', 'line', 'ellipse', 'polygon', 'path']),
  fill: z.union([z.string(), gradientFillSchema]).optional(),
  stroke: z.string().optional(),
  strokeWidth: z.number().optional(),
  opacity: z.number().min(0).max(1).optional(),
  borderRadius: z.number().optional(),
  layout: layoutConstraintsSchema,
  effects: elementEffectsSchema,
  path: z.string().optional(),
  points: z.number().optional(),
  innerRadius: z.number().min(0).max(1).optional(),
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
    effects: elementEffectsSchema,
  }),
])

// --- Phase 5: Background schemas ---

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
    blur: z.number().optional(),
    filters: imageFiltersSchema,
  }).optional(),
  overlay: z.object({
    color: z.string(),
    opacity: z.number().min(0).max(1),
  }).optional(),
}).optional()

// --- Phase 6: Post-processing schemas ---

const framePostProcessSchema = z.object({
  vignette: z.object({
    intensity: z.number(),
    radius: z.number(),
  }).optional(),
  colorGrade: z.object({
    brightness: z.number().optional(),
    saturation: z.number().optional(),
    hue: z.number().optional(),
    gamma: z.number().optional(),
  }).optional(),
  grain: z.object({
    intensity: z.number(),
  }).optional(),
}).optional()

export const frameSchema = z.object({
  elements: z.array(layoutElementSchema),
  background: backgroundSchema,
  width: z.number().optional(),
  height: z.number().optional(),
  postProcess: framePostProcessSchema,
})

export const contentSpecSchema = z.object({
  type: z.string(),
  platform: z.string().optional(),
  frames: z.array(frameSchema).min(1),
  caption: z.string().optional(),
  hashtags: z.array(z.string()).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
})
