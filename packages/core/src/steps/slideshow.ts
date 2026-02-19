import { z } from 'zod'
import { generateSlideshow, slideshowSchema } from '../actions/slideshow/index.ts'
import { slideshowPrompt } from '../prompts/slideshow/v1.ts'
import { defineStep } from './defineStep.ts'
import { hash } from '../utils/hash.ts'

const slideshowInputSchema = z.object({
  topic: z.string(),
  style: z.string().optional(),
  slideCount: z.number().optional(),
  variants: z.number().optional(),
  pick: z.number().optional(),
})

export const slideshow = (opts?: { variants?: number }) =>
  defineStep({
    id: 'slideshow',
    version: '1',
    inputSchema: slideshowInputSchema,
    outputSchema: z.any(),

    cacheKey: (inputs, config) =>
      hash({
        step: 'slideshow',
        inputs,
        platform: config.platform.id,
        provider: config.provider.id,
        prompt: slideshowPrompt.version,
        brandVoice: config.brand.voice,
      }),

    async run(ctx, inputs) {
      const variantCount = opts?.variants ?? (inputs as any).variants ?? 1
      const variants = []

      for (let i = 0; i < variantCount; i++) {
        ctx.log.info(`Generating slideshow variant ${i + 1}/${variantCount}`)

        const result = await generateSlideshow(
          { platform: ctx.platform, provider: ctx.provider, brand: ctx.brand },
          {
            topic: (inputs as any).topic ?? String(inputs),
            style: (inputs as any).style,
            slideCount: (inputs as any).slideCount,
            seed: variantCount > 1 ? i : undefined,
          },
        )

        const artifact = ctx.writeArtifact(`views.slideshow.v1`, result)
        variants.push(artifact)

        ctx.emit({
          type: 'slideshow:variant',
          data: { variant: i, artifactId: artifact.id, slideCount: result.slides.length },
          timestamp: new Date().toISOString(),
        })
      }

      if (variants.length === 1) return variants[0]!

      return ctx.writeArtifact('views.slideshow-variants.v1', {
        variants: variants.map((v) => v.id),
        count: variants.length,
      })
    },
  })
