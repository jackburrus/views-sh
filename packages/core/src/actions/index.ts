export { generateSlideshow, slideshowSchema, slideSchema } from './slideshow/index.ts'
export type { GenerateSlideshowParams, GenerateSlideshowContext, SlideshowResult, Slide } from './slideshow/index.ts'

export { generateCaption, captionSchema } from './caption/index.ts'
export type { GenerateCaptionParams, GenerateCaptionContext, CaptionResult } from './caption/index.ts'

export { generateVoiceover, voiceoverSchema } from './voiceover/index.ts'
export type { GenerateVoiceoverParams, VoiceoverResult, TTSProvider } from './voiceover/index.ts'

export { generateContent } from './content/index.ts'
export type { GenerateContentParams, GenerateContentContext, ContentResult } from './content/index.ts'

export { analyzeImage } from './imageToTemplate/index.ts'
export type { AnalyzeImageParams, AnalyzeImageContext, AnalyzeImageResult, LayoutZone } from './imageToTemplate/index.ts'
