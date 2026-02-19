import { z } from 'zod'
import { generateCaption, captionSchema } from '../actions/caption/index.ts'
import { captionPrompt } from '../prompts/caption/v1.ts'
import { defineStep } from './defineStep.ts'
import { hash } from '../utils/hash.ts'

const captionInputSchema = z.object({
  topic: z.string(),
  slides: z.array(z.object({
    heading: z.string().optional(),
    body: z.string(),
  })).optional(),
  hookText: z.string().optional(),
})

export const caption = () =>
  defineStep({
    id: 'caption',
    version: '1',
    inputSchema: captionInputSchema,
    outputSchema: z.any(),

    cacheKey: (inputs, config) =>
      hash({
        step: 'caption',
        inputs,
        platform: config.platform.id,
        provider: config.provider.id,
        prompt: captionPrompt.version,
        brandVoice: config.brand.voice,
      }),

    async run(ctx, inputs) {
      // Try to get slideshow data from a previous step
      let slides: Array<{ heading?: string; body: string }> | undefined
      let hookText: string | undefined

      try {
        const slideshowArtifact = ctx.getArtifact<{
          slides: Array<{ heading?: string; body: string }>
          hookText?: string
        }>('slideshow')
        slides = slideshowArtifact.data.slides
        hookText = slideshowArtifact.data.hookText
      } catch {
        // No slideshow artifact, use inputs directly
        slides = (inputs as any).slides
        hookText = (inputs as any).hookText
      }

      ctx.log.info('Generating caption')

      const result = await generateCaption(
        { platform: ctx.platform, provider: ctx.provider, brand: ctx.brand },
        {
          topic: (inputs as any).topic ?? String(inputs),
          slides,
          hookText,
        },
      )

      return ctx.writeArtifact('views.caption.v1', result)
    },
  })
