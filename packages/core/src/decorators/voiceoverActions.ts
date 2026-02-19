import type { ViewsClient } from '../client/types.ts'
import { generateVoiceover, type TTSProvider } from '../actions/voiceover/index.ts'
import type { Slide } from '../actions/slideshow/generateSlideshow.ts'

export type VoiceoverActionParams = {
  slides: Slide[]
  tts: TTSProvider
  voice?: string
  speed?: number
  outputDir?: string
}

export function voiceoverActions(client: ViewsClient) {
  return {
    generateVoiceover: async (params: VoiceoverActionParams) => {
      return generateVoiceover({
        slides: params.slides,
        tts: params.tts,
        voice: params.voice,
        speed: params.speed,
        outputDir: params.outputDir ?? './output/voiceover',
      })
    },
  }
}
