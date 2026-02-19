// Client
export { createViews } from './client/index.ts'
export type { ViewsClient, ViewsConfig, PipelineBuilder, PipelineDefinition } from './client/index.ts'

// Config helpers
export { defineViews, pipeline } from './utils/index.ts'
export { defineBrand } from './brand/index.ts'

// Types
export type { Artifact } from './artifacts/index.ts'
export type { Run, RunStatus, StepStatus } from './runner/index.ts'
export type { Step, StepContext } from './steps/index.ts'
export type { Platform, ContentFormat, ValidationIssue } from './platforms/types.ts'
export type { Provider, Message, CompletionResult } from './providers/types.ts'
export type { BrandPack } from './brand/index.ts'
export type { PromptPack } from './prompts/index.ts'
export type { ScoreResult, EvalResult, Evaluator } from './eval/index.ts'
export type { LintResult } from './lint/index.ts'
export type { Template, Slide } from './renderers/index.ts'

// Actions
export { generateSlideshow, slideshowSchema } from './actions/index.ts'
export type { GenerateSlideshowParams, SlideshowResult } from './actions/index.ts'
export { generateCaption, captionSchema } from './actions/index.ts'
export type { GenerateCaptionParams, CaptionResult } from './actions/index.ts'
export { generateVoiceover, voiceoverSchema } from './actions/index.ts'
export type { GenerateVoiceoverParams, VoiceoverResult, TTSProvider } from './actions/index.ts'

// Decorators
export { slideshowActions } from './decorators/index.ts'
export { captionActions } from './decorators/index.ts'
export { renderActions } from './decorators/index.ts'
export { voiceoverActions } from './decorators/index.ts'

// Steps
export { defineStep, slideshow, caption, score, render, exportBundle, voiceover } from './steps/index.ts'

// Eval
export { heuristicEvaluator } from './eval/index.ts'
export { llmJudgeEvaluator } from './eval/index.ts'

// Lint
export { lint, normalize, lintAndNormalize, reviseLoop } from './lint/index.ts'

// Renderers
export { renderSlide, renderSlides } from './renderers/index.ts'

// Templates
export {
  basicTemplate, devlogTemplate, linkedinCarouselTemplate,
  instagramCarouselTemplate, instagramStoryTemplate,
  youtubeThumbnailTemplate, twitterCardTemplate,
} from './templates/index.ts'

// Template Registry
export { registerTemplate, resolveTemplate, listTemplates, registerTemplates } from './templates/index.ts'

// Plugins
export { definePlugin, registerPlugin, getPlugin, listPlugins } from './plugins/index.ts'
export type { Plugin } from './plugins/index.ts'

// Runner
export { runPipeline, resumePipeline, listCacheEntries, clearCache, getCacheDir, packRun, listArtifacts } from './runner/index.ts'
export type { PackResult } from './runner/index.ts'

// Utils
export { hash } from './utils/index.ts'
