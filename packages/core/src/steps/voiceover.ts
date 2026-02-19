import { z } from 'zod'
import { defineStep } from './defineStep.ts'
import { hash } from '../utils/hash.ts'
import { generateVoiceover, type TTSProvider } from '../actions/voiceover/index.ts'
import type { Slide } from '../actions/slideshow/generateSlideshow.ts'

const voiceoverInputSchema = z.object({
  topic: z.string().optional(),
  voice: z.string().optional(),
  speed: z.number().optional(),
})

export type VoiceoverStepOptions = {
  tts: TTSProvider
  voice?: string
  speed?: number
  outputDir?: string
}

export const voiceover = (opts: VoiceoverStepOptions) =>
  defineStep({
    id: 'voiceover',
    version: '1',
    inputSchema: voiceoverInputSchema,
    outputSchema: z.any(),

    cacheKey: (inputs, config) =>
      hash({
        step: 'voiceover',
        inputs,
        ttsId: opts.tts.id,
        voice: opts.voice,
        speed: opts.speed,
        platform: config.platform.id,
      }),

    async run(ctx, inputs) {
      // Get slides from previous step
      let slides: Slide[]
      try {
        const slideshowArtifact = ctx.getArtifact<{
          slides: Slide[]
        }>('slideshow')
        slides = slideshowArtifact.data.slides
      } catch {
        ctx.log.error('No slideshow artifact found. Run the slideshow step first.')
        throw new Error('No slideshow artifact found')
      }

      ctx.log.info(`Generating voiceover for ${slides.length} slides`)

      const outputDir = opts.outputDir ?? `.views/runs/${ctx.runId}/artifacts/voiceover`

      const result = await generateVoiceover({
        slides,
        tts: opts.tts,
        voice: (inputs as any).voice ?? opts.voice,
        speed: (inputs as any).speed ?? opts.speed,
        outputDir,
      })

      const audioPaths = result.segments
        .map(s => s.audioPath)
        .filter((p): p is string => !!p)

      ctx.log.info(`Generated ${audioPaths.length} audio segments (${result.totalDurationMs}ms total)`)

      return ctx.writeArtifact('views.voiceover.v1', {
        segments: result.segments,
        totalDurationMs: result.totalDurationMs,
        outputDir,
      }, audioPaths)
    },
  })
