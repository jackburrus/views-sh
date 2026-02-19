// Client
export { createViews } from './client/index.ts'
export type { ViewsClient, ViewsConfig, PipelineBuilder, PipelineDefinition } from './client/index.ts'

// Config helpers
export { defineViews, pipeline } from './utils/index.ts'
export { defineBrand } from './brand/index.ts'

// Types — Brand
export type { BrandPack, ColorRoles, FontRoles, LogoConfig } from './brand/index.ts'
export { resolveBrand, resolveToken, isBrandToken, resolveTokenOrValue } from './brand/index.ts'
export type { ResolvedBrand } from './brand/index.ts'

// Types — Layout
export type {
  Position, LayoutConstraints, TextStyle,
  TextElement, ImageElement, ShapeElement, ContainerElement, LayoutElement,
  Background, Frame, ContentSpec,
  DropShadow, Transform, BlendMode, ElementEffects,
  ImageFilters, GradientFill, FramePostProcess,
} from './layout/index.ts'
export {
  textElementSchema, imageElementSchema, shapeElementSchema,
  layoutElementSchema, frameSchema, contentSpecSchema,
} from './layout/index.ts'
export { escapeXml, wrapText, renderElementSvg, buildFrameSvg } from './layout/index.ts'
export { resolveFrame } from './layout/index.ts'
export { renderFrame, renderFrames } from './layout/index.ts'
export type { RenderFrameOptions } from './layout/index.ts'
export { registerElementType, getElementType, listElementTypes } from './layout/index.ts'
export type { CustomElementType } from './layout/index.ts'

// Types — Core
export type { Artifact } from './artifacts/index.ts'
export type { Run, RunStatus, StepStatus } from './runner/index.ts'
export type { Step, StepContext } from './steps/index.ts'
export type { Platform, ContentFormat, ValidationIssue } from './platforms/types.ts'
export type { Provider, Message, CompletionResult } from './providers/types.ts'
export type { PromptPack } from './prompts/index.ts'
export type { ScoreResult, EvalResult, Evaluator } from './eval/index.ts'
export type { LintResult } from './lint/index.ts'
export type { Template, TemplateSlot } from './renderers/index.ts'

// Actions — Slideshow (legacy)
export { generateSlideshow, slideshowSchema } from './actions/index.ts'
export type { GenerateSlideshowParams, SlideshowResult } from './actions/index.ts'

// Actions — Content
export { generateContent } from './actions/index.ts'
export type { GenerateContentParams, ContentResult } from './actions/index.ts'

// Actions — Caption
export { generateCaption, captionSchema } from './actions/index.ts'
export type { GenerateCaptionParams, CaptionResult } from './actions/index.ts'

// Actions — Voiceover
export { generateVoiceover, voiceoverSchema } from './actions/index.ts'
export type { GenerateVoiceoverParams, VoiceoverResult, TTSProvider } from './actions/index.ts'

// Actions — Image to Template
export { analyzeImage } from './actions/index.ts'
export type { AnalyzeImageParams, AnalyzeImageResult, LayoutZone } from './actions/index.ts'

// Decorators
export { slideshowActions } from './decorators/index.ts'
export { captionActions } from './decorators/index.ts'
export { renderActions } from './decorators/index.ts'
export { voiceoverActions } from './decorators/index.ts'
export { contentActions } from './decorators/index.ts'
export { imageTemplateActions } from './decorators/index.ts'

// Steps
export { defineStep, slideshow, content, caption, score, render, exportBundle, voiceover } from './steps/index.ts'

// Eval
export { heuristicEvaluator } from './eval/index.ts'
export { llmJudgeEvaluator } from './eval/index.ts'

// Lint
export { lint, normalize, lintAndNormalize, reviseLoop } from './lint/index.ts'

// Renderers
export { renderTemplate, renderTemplateToFiles } from './renderers/index.ts'

// Templates
export {
  basicTemplate, devlogTemplate, linkedinCarouselTemplate,
  instagramCarouselTemplate, instagramStoryTemplate,
  youtubeThumbnailTemplate, twitterCardTemplate,
} from './templates/index.ts'

// Template Registry
export { registerTemplate, resolveTemplate, listTemplates, registerTemplates, findTemplates } from './templates/index.ts'

// Plugins
export { definePlugin, registerPlugin, getPlugin, listPlugins } from './plugins/index.ts'
export type { Plugin, PluginCommand, PluginHooks } from './plugins/index.ts'

// Runner
export { runPipeline, resumePipeline, listCacheEntries, clearCache, getCacheDir, packRun, listArtifacts } from './runner/index.ts'
export type { PackResult } from './runner/index.ts'

// Utils
export { hash } from './utils/index.ts'
