import { z } from 'zod'
import { defineStep } from './defineStep.ts'
import { hash } from '../utils/hash.ts'
import { resolveTemplate, listTemplates } from '../templates/registry.ts'
import type { Slide } from '../renderers/types.ts'

const renderInputSchema = z.object({
  topic: z.string().optional(),
  template: z.string().optional(),
})

export type RenderStepOptions = {
  template?: string
  outputDir?: string
}

export const render = (opts?: RenderStepOptions) =>
  defineStep({
    id: 'render',
    version: '1',
    inputSchema: renderInputSchema,
    outputSchema: z.any(),

    cacheKey: (inputs, config) =>
      hash({
        step: 'render',
        inputs,
        template: opts?.template ?? 'auto',
        platform: config.platform.id,
        brandColors: config.brand.visual.colors,
      }),

    async run(ctx, inputs) {
      // Get slides from previous step
      let slides: Slide[]
      let hookText: string | undefined

      try {
        const slideshowArtifact = ctx.getArtifact<{
          slides: Slide[]
          hookText?: string
        }>('slideshow')
        slides = slideshowArtifact.data.slides
        hookText = slideshowArtifact.data.hookText
      } catch {
        ctx.log.error('No slideshow artifact found. Run the slideshow step first.')
        throw new Error('No slideshow artifact found')
      }

      // Resolve template from registry
      const templateId = opts?.template ?? (inputs as any).template ?? `${ctx.platform.id}-basic`
      const template = resolveTemplate(templateId)

      if (!template) {
        const available = listTemplates().join(', ')
        ctx.log.error(`Template not found: ${templateId}. Available: ${available}`)
        throw new Error(`Template not found: ${templateId}`)
      }

      ctx.log.info(`Rendering ${slides.length} slides with template: ${template.name}`)

      const dimensions = ctx.platform.dimensions.carousel ?? ctx.platform.dimensions.image
      const outputDir = opts?.outputDir ?? `.views/runs/${ctx.runId}/artifacts/render`

      const paths: string[] = []
      const { mkdir } = await import('node:fs/promises')
      await mkdir(outputDir, { recursive: true })

      for (let i = 0; i < slides.length; i++) {
        const slide = slides[i]!
        ctx.log.info(`  Rendering slide ${i + 1}/${slides.length}`)

        const buffer = await template.renderSlide({
          slide,
          index: i,
          total: slides.length,
          brand: ctx.brand,
          dimensions,
        })

        const filename = `slide-${String(i + 1).padStart(2, '0')}.png`
        const path = `${outputDir}/${filename}`
        await Bun.write(path, buffer)
        paths.push(path)
      }

      ctx.log.info(`Rendered ${paths.length} slides to ${outputDir}`)

      return ctx.writeArtifact('views.render.v1', {
        template: templateId,
        slides: slides.length,
        outputDir,
        files: paths,
        hookText,
      }, paths)
    },
  })
