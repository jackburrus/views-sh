import { z } from 'zod'
import { defineStep } from './defineStep.ts'
import { hash } from '../utils/hash.ts'
import { resolveTemplate, listTemplates } from '../templates/registry.ts'
import { renderFrame } from '../layout/renderer.ts'
import type { ContentSpec, Frame } from '../layout/types.ts'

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
    version: '2',
    inputSchema: renderInputSchema,
    outputSchema: z.any(),

    cacheKey: (inputs, config) =>
      hash({
        step: 'render',
        inputs,
        template: opts?.template ?? 'auto',
        platform: config.platform.id,
        brandColors: JSON.stringify(config.brand.visual.colors),
      }),

    async run(ctx, inputs) {
      const dimensions = ctx.platform.dimensions.carousel ?? ctx.platform.dimensions.image
      const outputDir = opts?.outputDir ?? `.views/runs/${ctx.runId}/artifacts/render`

      // Try to get ContentSpec from content step first
      let frames: Frame[] | undefined
      let caption: string | undefined
      let hashtags: string[] | undefined

      try {
        const contentArtifact = ctx.getArtifact<ContentSpec>('content')
        frames = contentArtifact.data.frames
        caption = contentArtifact.data.caption
        hashtags = contentArtifact.data.hashtags
      } catch {
        // Fall back to slideshow artifact for backwards compat
        try {
          const slideshowArtifact = ctx.getArtifact<{
            slides?: Array<{ heading?: string; body: string; footnote?: string }>
            frames?: Frame[]
            hookText?: string
          }>('slideshow')

          if (slideshowArtifact.data.frames) {
            frames = slideshowArtifact.data.frames
          } else if (slideshowArtifact.data.slides) {
            // Convert old slides to frames using template
            const templateId = opts?.template ?? (inputs as any).template ?? `${ctx.platform.id}-basic`
            const template = resolveTemplate(templateId)

            if (!template) {
              const available = listTemplates().join(', ')
              ctx.log.error(`Template not found: ${templateId}. Available: ${available}`)
              throw new Error(`Template not found: ${templateId}`)
            }

            frames = slideshowArtifact.data.slides.map((slide, i) =>
              template.baseFrame({
                slotValues: {
                  heading: slide.heading ?? '',
                  body: slide.body,
                  footnote: slide.footnote ?? '',
                },
                index: i,
                total: slideshowArtifact.data.slides!.length,
              })
            )
          }
        } catch {
          ctx.log.error('No content or slideshow artifact found.')
          throw new Error('No content or slideshow artifact found')
        }
      }

      if (!frames?.length) {
        throw new Error('No frames to render')
      }

      // If a template is specified, use it to wrap the frames
      const templateId = opts?.template ?? (inputs as any).template
      if (templateId) {
        const template = resolveTemplate(templateId)
        if (template) {
          ctx.log.info(`Using template: ${template.name}`)
        }
      }

      ctx.log.info(`Rendering ${frames.length} frames`)

      const { mkdir } = await import('node:fs/promises')
      await mkdir(outputDir, { recursive: true })

      const paths: string[] = []
      for (let i = 0; i < frames.length; i++) {
        ctx.log.info(`  Rendering frame ${i + 1}/${frames.length}`)
        const buffer = await renderFrame(frames[i]!, { brand: ctx.brand, dimensions })
        const filename = `frame-${String(i + 1).padStart(2, '0')}.png`
        const path = `${outputDir}/${filename}`
        await Bun.write(path, buffer)
        paths.push(path)
      }

      ctx.log.info(`Rendered ${paths.length} frames to ${outputDir}`)

      return ctx.writeArtifact('views.render.v1', {
        template: templateId ?? 'direct',
        frames: frames.length,
        outputDir,
        files: paths,
        caption,
        hashtags,
      }, paths)
    },
  })
