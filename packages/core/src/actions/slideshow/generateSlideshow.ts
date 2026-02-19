import { z } from 'zod'
import type { Platform } from '../../platforms/types.ts'
import type { Provider } from '../../providers/types.ts'
import type { BrandPack } from '../../brand/types.ts'
import { slideshowPrompt } from '../../prompts/slideshow/v1.ts'

export const slideSchema = z.object({
  heading: z.string().optional(),
  body: z.string(),
  footnote: z.string().optional(),
})

export const slideshowSchema = z.object({
  hookText: z.string(),
  slides: z.array(slideSchema).min(1),
  caption: z.string().optional(),
  hashtags: z.array(z.string()).optional(),
  style: z.string().optional(),
})

export type SlideshowResult = z.infer<typeof slideshowSchema>
export type Slide = z.infer<typeof slideSchema>

export type GenerateSlideshowParams = {
  topic: string
  style?: string
  slideCount?: number
  seed?: number
}

export type GenerateSlideshowContext = {
  platform: Platform
  provider: Provider
  brand: BrandPack
}

export async function generateSlideshow(
  ctx: GenerateSlideshowContext,
  params: GenerateSlideshowParams,
): Promise<SlideshowResult> {
  const { system, messages } = slideshowPrompt.render({
    platform: ctx.platform,
    brand: ctx.brand,
    topic: params.topic,
    style: params.style,
    slideCount: params.slideCount,
  })

  const result = await ctx.provider.structured({
    schema: slideshowSchema,
    system,
    messages,
    temperature: params.seed !== undefined ? 0.9 : 0.7,
  })

  // Normalize with platform hooks
  let slideshow = result.data
  if (ctx.platform.normalize?.slideCount) {
    const maxSlides = ctx.platform.normalize.slideCount(slideshow.slides.length)
    if (slideshow.slides.length > maxSlides) {
      slideshow = { ...slideshow, slides: slideshow.slides.slice(0, maxSlides) }
    }
  }
  if (slideshow.caption && ctx.platform.normalize?.caption) {
    slideshow = { ...slideshow, caption: ctx.platform.normalize.caption(slideshow.caption) }
  }
  if (slideshow.hashtags && ctx.platform.normalize?.hashtags) {
    slideshow = { ...slideshow, hashtags: ctx.platform.normalize.hashtags(slideshow.hashtags) }
  }

  return slideshow
}
