import { z } from 'zod'
import type { Slide } from '../slideshow/generateSlideshow.ts'

export const voiceoverSchema = z.object({
  segments: z.array(z.object({
    slideIndex: z.number(),
    text: z.string(),
    audioPath: z.string().optional(),
    durationMs: z.number().optional(),
  })),
  totalDurationMs: z.number().optional(),
})

export type VoiceoverResult = z.infer<typeof voiceoverSchema>

export type TTSProvider = {
  id: string
  /** Generate speech audio from text, returns audio buffer */
  synthesize(params: {
    text: string
    voice?: string
    speed?: number
  }): Promise<{ buffer: Buffer; durationMs: number }>
}

export type GenerateVoiceoverParams = {
  slides: Slide[]
  /** TTS provider to use */
  tts: TTSProvider
  /** Voice ID or name */
  voice?: string
  /** Speaking speed (0.5 - 2.0, default 1.0) */
  speed?: number
  /** Output directory for audio files */
  outputDir: string
}

export async function generateVoiceover(params: GenerateVoiceoverParams): Promise<VoiceoverResult> {
  const { slides, tts, voice, speed, outputDir } = params

  const { mkdir } = await import('node:fs/promises')
  await mkdir(outputDir, { recursive: true })

  const segments: VoiceoverResult['segments'] = []
  let totalDurationMs = 0

  for (let i = 0; i < slides.length; i++) {
    const slide = slides[i]!
    // Combine heading and body for narration
    const parts: string[] = []
    if (slide.heading) parts.push(slide.heading)
    if (slide.body) parts.push(slide.body)
    const text = parts.join('. ')

    if (!text) {
      segments.push({ slideIndex: i, text: '' })
      continue
    }

    const { buffer, durationMs } = await tts.synthesize({ text, voice, speed })

    const filename = `voiceover-${String(i + 1).padStart(2, '0')}.mp3`
    const audioPath = `${outputDir}/${filename}`
    await Bun.write(audioPath, buffer)

    totalDurationMs += durationMs
    segments.push({ slideIndex: i, text, audioPath, durationMs })
  }

  return { segments, totalDurationMs }
}
