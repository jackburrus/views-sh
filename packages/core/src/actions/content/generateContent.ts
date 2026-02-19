import { z } from 'zod'
import type { Platform } from '../../platforms/types.ts'
import type { Provider } from '../../providers/types.ts'
import type { BrandPack } from '../../brand/types.ts'
import { contentSpecSchema } from '../../layout/schemas.ts'
import type { ContentSpec } from '../../layout/types.ts'

export const contentElementSchema = z.object({
  type: z.enum(['text', 'image', 'shape']),
  content: z.string().optional(),
  src: z.string().optional(),
  shape: z.enum(['rect', 'circle', 'line']).optional(),
  style: z.record(z.string(), z.unknown()).optional(),
  layout: z.record(z.string(), z.unknown()).optional(),
  fill: z.string().optional(),
  opacity: z.number().optional(),
})

export type GenerateContentParams = {
  topic: string
  type?: string
  style?: string
  frameCount?: number
  template?: string
  seed?: number
}

export type GenerateContentContext = {
  platform: Platform
  provider: Provider
  brand: BrandPack
}

export type ContentResult = ContentSpec

export async function generateContent(
  ctx: GenerateContentContext,
  params: GenerateContentParams,
): Promise<ContentResult> {
  const frameCount = params.frameCount ?? 8
  const style = params.style ?? 'educational'
  const contentType = params.type ?? 'carousel'

  const dimensions = ctx.platform.dimensions.carousel ?? ctx.platform.dimensions.image

  const system = `You are an expert ${ctx.platform.name} content creator.

Platform: ${ctx.platform.name}
Dimensions: ${dimensions.width}x${dimensions.height} (${dimensions.aspectRatio})
Max slides: ${ctx.platform.limits.maxSlides ?? 'unlimited'}
${ctx.platform.rules.hookWindow ? `Hook window: ${ctx.platform.rules.hookWindow}s` : ''}

Brand voice: ${ctx.brand.voice}
Tone: ${ctx.brand.tone}
${ctx.brand.taboo?.length ? `NEVER use: ${ctx.brand.taboo.join(', ')}` : ''}
${ctx.brand.formatting?.emojis === false ? 'No emojis.' : ''}
CTA style: ${ctx.brand.cta?.style ?? 'soft'}

Create ${frameCount} frames for a ${style} ${contentType}.

Each frame has positioned layout elements. Use brand tokens for colors/fonts:
- Colors: "@primary", "@secondary", "@accent", "@background", "@text", "@textSecondary"
- Fonts: "@heading", "@body", "@caption"

Respond with ONLY valid JSON matching this schema:
{
  "type": "${contentType}",
  "platform": "${ctx.platform.id}",
  "frames": [
    {
      "elements": [
        {
          "type": "text",
          "content": "Your heading text",
          "style": { "family": "@heading", "size": 64, "weight": "bold", "color": "@text", "align": "center" },
          "layout": { "x": 80, "y": 200, "width": ${dimensions.width - 160} }
        },
        {
          "type": "text",
          "content": "Body text here",
          "style": { "family": "@body", "size": 42, "color": "@text", "align": "center", "opacity": 0.9 },
          "layout": { "x": 80, "y": 400, "width": ${dimensions.width - 160} }
        }
      ],
      "background": { "color": "@primary" }
    }
  ],
  "caption": "Post caption",
  "hashtags": ["tag1", "tag2"]
}

Rules:
- Frame 1 is the hook — grab attention immediately
- Each frame: ONE distinct insight
- Final frame: CTA matching brand style
- Keep text concise — visual medium
- Position elements within safe zones (keep text away from edges)
- Use shape elements for accent bars, dividers, decorative elements`

  const result = await ctx.provider.structured({
    schema: contentSpecSchema,
    system,
    messages: [
      { role: 'user', content: `Create content about: ${params.topic}` },
    ],
    temperature: params.seed !== undefined ? 0.9 : 0.7,
  })

  let content = result.data as unknown as ContentSpec

  // Normalize with platform hooks
  if (content.caption && ctx.platform.normalize?.caption) {
    content = { ...content, caption: ctx.platform.normalize.caption(content.caption) }
  }
  if (content.hashtags && ctx.platform.normalize?.hashtags) {
    content = { ...content, hashtags: ctx.platform.normalize.hashtags(content.hashtags) }
  }

  return content
}
