import { z } from 'zod'
import type { Platform } from '../../platforms/types.ts'
import type { Provider, ContentBlock } from '../../providers/types.ts'
import type { ColorRoles, FontRoles } from '../../brand/types.ts'
import type { Template, TemplateSlot } from '../../renderers/types.ts'
import type { Frame, LayoutElement } from '../../layout/types.ts'

export type AnalyzeImageParams = {
  image: string | Buffer
  platform?: string
  hint?: string
}

export type AnalyzeImageContext = {
  platform: Platform
  provider: Provider
}

export type LayoutZone = {
  name: string
  x: number
  y: number
  width: number
  height: number
  content: string
  type: 'heading' | 'body' | 'caption' | 'image' | 'decorative'
}

export type AnalyzeImageResult = {
  template: Template
  colors: ColorRoles
  fonts: { heading: string; body: string }
  zones: LayoutZone[]
  confidence: number
}

const analysisSchema = z.object({
  colors: z.object({
    primary: z.string(),
    secondary: z.string().optional(),
    accent: z.string().optional(),
    background: z.string(),
    text: z.string(),
    textSecondary: z.string().optional(),
  }),
  fonts: z.object({
    heading: z.string(),
    body: z.string(),
  }),
  zones: z.array(z.object({
    name: z.string(),
    x: z.number(),
    y: z.number(),
    width: z.number(),
    height: z.number(),
    content: z.string(),
    type: z.enum(['heading', 'body', 'caption', 'image', 'decorative']),
  })),
  confidence: z.number().min(0).max(1),
})

export async function analyzeImage(
  ctx: AnalyzeImageContext,
  params: AnalyzeImageParams,
): Promise<AnalyzeImageResult> {
  const dimensions = ctx.platform.dimensions.carousel ?? ctx.platform.dimensions.image

  // Build image content block for vision
  let imageSource: string
  if (Buffer.isBuffer(params.image)) {
    imageSource = `data:image/png;base64,${params.image.toString('base64')}`
  } else if (params.image.startsWith('data:') || params.image.startsWith('http')) {
    imageSource = params.image
  } else {
    // File path — read and base64 encode
    const buffer = Buffer.from(await Bun.file(params.image).arrayBuffer())
    imageSource = `data:image/png;base64,${buffer.toString('base64')}`
  }

  const imageBlock: ContentBlock = { type: 'image', source: imageSource }

  const system = `You are an expert visual designer analyzing images to extract templates.

Analyze the provided image and extract:
1. Color palette as semantic roles (primary, secondary, accent, background, text, textSecondary)
2. Font families used (heading and body)
3. Layout zones — regions of the image containing content

Target platform: ${ctx.platform.name} (${dimensions.width}x${dimensions.height})
${params.hint ? `Hint: ${params.hint}` : ''}

Respond with ONLY valid JSON:
{
  "colors": { "primary": "#hex", "background": "#hex", "text": "#hex", ... },
  "fonts": { "heading": "Font Name", "body": "Font Name" },
  "zones": [
    { "name": "heading", "x": 80, "y": 200, "width": 920, "height": 100, "content": "detected text", "type": "heading" }
  ],
  "confidence": 0.85
}`

  const result = await ctx.provider.structured({
    schema: analysisSchema,
    system,
    messages: [
      { role: 'user', content: [
        { type: 'text', text: 'Analyze this image and extract a template:' },
        imageBlock,
      ]},
    ],
  })

  const analysis = result.data

  // Build slots from detected zones
  const slots: TemplateSlot[] = analysis.zones.map(zone => ({
    name: zone.name,
    accepts: [zone.type === 'image' ? 'image' : 'text'] as ('text' | 'image')[],
    required: zone.type === 'heading' || zone.type === 'body',
    default: zone.content,
    description: `${zone.type} zone at (${zone.x}, ${zone.y})`,
  }))

  // Build template from detected layout
  const template: Template = {
    id: `analyzed-${Date.now()}`,
    name: 'Analyzed Template',
    platform: params.platform ?? ctx.platform.id,
    description: 'Template extracted from image analysis',
    tags: ['analyzed', 'auto-generated'],
    dimensions,
    slots,
    baseFrame({ slotValues, index, total }) {
      const elements: LayoutElement[] = analysis.zones.map(zone => {
        if (zone.type === 'image') {
          return {
            type: 'image' as const,
            src: slotValues[zone.name] ?? '',
            layout: { x: zone.x, y: zone.y, width: zone.width, height: zone.height },
          }
        }
        const fontSize = zone.type === 'heading' ? 64
          : zone.type === 'caption' ? 28
          : 42
        const weight = zone.type === 'heading' ? 'bold' as const : 'normal' as const
        return {
          type: 'text' as const,
          content: slotValues[zone.name] ?? zone.content,
          style: {
            family: zone.type === 'heading' ? analysis.fonts.heading : analysis.fonts.body,
            size: fontSize,
            weight,
            color: analysis.colors.text,
          },
          layout: { x: zone.x, y: zone.y, width: zone.width },
        }
      })

      return {
        background: { color: analysis.colors.background },
        elements,
      }
    },
  }

  return {
    template,
    colors: {
      primary: analysis.colors.primary,
      secondary: analysis.colors.secondary,
      accent: analysis.colors.accent,
      background: analysis.colors.background,
      text: analysis.colors.text,
      textSecondary: analysis.colors.textSecondary,
    },
    fonts: analysis.fonts,
    zones: analysis.zones,
    confidence: analysis.confidence,
  }
}
