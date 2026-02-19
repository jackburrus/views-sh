import { z } from 'zod'
import type { Platform } from '../../platforms/types.ts'
import type { Provider } from '../../providers/types.ts'
import type { BrandPack } from '../../brand/types.ts'
import { captionPrompt } from '../../prompts/caption/v1.ts'

export const captionSchema = z.object({
  caption: z.string(),
  hashtags: z.array(z.string()),
})

export type CaptionResult = z.infer<typeof captionSchema>

export type GenerateCaptionParams = {
  topic: string
  slides?: Array<{ heading?: string; body: string }>
  hookText?: string
}

export type GenerateCaptionContext = {
  platform: Platform
  provider: Provider
  brand: BrandPack
}

export async function generateCaption(
  ctx: GenerateCaptionContext,
  params: GenerateCaptionParams,
): Promise<CaptionResult> {
  const { system, messages } = captionPrompt.render({
    platform: ctx.platform,
    brand: ctx.brand,
    topic: params.topic,
    slides: params.slides,
    hookText: params.hookText,
  })

  const result = await ctx.provider.structured({
    schema: captionSchema,
    system,
    messages,
  })

  // Normalize with platform hooks
  let caption = result.data
  if (ctx.platform.normalize?.caption) {
    caption = { ...caption, caption: ctx.platform.normalize.caption(caption.caption) }
  }
  if (ctx.platform.normalize?.hashtags) {
    caption = { ...caption, hashtags: ctx.platform.normalize.hashtags(caption.hashtags) }
  }

  return caption
}
