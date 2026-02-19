import { z } from 'zod'
import { generateContent } from '../actions/content/index.ts'
import { defineStep } from './defineStep.ts'
import { hash } from '../utils/hash.ts'

const contentInputSchema = z.object({
  topic: z.string(),
  type: z.string().optional(),
  style: z.string().optional(),
  frameCount: z.number().optional(),
  template: z.string().optional(),
  variants: z.number().optional(),
})

export const content = (opts?: { variants?: number }) =>
  defineStep({
    id: 'content',
    version: '1',
    inputSchema: contentInputSchema,
    outputSchema: z.any(),

    cacheKey: (inputs, config) =>
      hash({
        step: 'content',
        inputs,
        platform: config.platform.id,
        provider: config.provider.id,
        brandVoice: config.brand.voice,
      }),

    async run(ctx, inputs) {
      const variantCount = opts?.variants ?? (inputs as any).variants ?? 1
      const variants = []

      for (let i = 0; i < variantCount; i++) {
        ctx.log.info(`Generating content variant ${i + 1}/${variantCount}`)

        const result = await generateContent(
          { platform: ctx.platform, provider: ctx.provider, brand: ctx.brand },
          {
            topic: (inputs as any).topic ?? String(inputs),
            type: (inputs as any).type,
            style: (inputs as any).style,
            frameCount: (inputs as any).frameCount,
            template: (inputs as any).template,
            seed: variantCount > 1 ? i : undefined,
          },
        )

        const artifact = ctx.writeArtifact('views.content.v1', result)
        variants.push(artifact)

        ctx.emit({
          type: 'content:variant',
          data: { variant: i, artifactId: artifact.id, frameCount: result.frames.length },
          timestamp: new Date().toISOString(),
        })
      }

      if (variants.length === 1) return variants[0]!

      return ctx.writeArtifact('views.content-variants.v1', {
        variants: variants.map(v => v.id),
        count: variants.length,
      })
    },
  })
