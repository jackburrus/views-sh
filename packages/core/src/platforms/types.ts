export type ContentFormat = 'video' | 'image' | 'carousel' | 'text'

export type DimensionSpec = {
  width: number
  height: number
  aspectRatio: string
}

export type PlatformLimits = {
  maxDuration?: number
  maxSlides?: number
  maxCaptionLength?: number
  maxHashtags?: number
  maxFileSize?: number
}

export type PlatformRules = {
  hookWindow?: number
  optimalDuration?: [number, number]
  textPlacement?: { safeZone: { top: number; bottom: number } }
  hashtagStrategy?: string
  postingTimes?: string[]
}

export type PlatformExport = {
  format: 'mp4' | 'png' | 'pdf' | 'jpg'
  codec?: string
  fps?: number
  quality?: number
}

export type ValidationIssue = {
  level: 'error' | 'warning'
  message: string
  field: string
}

export type PlatformScoreResult = {
  metric: string
  score: number
  max: number
  note?: string
}

export type PlatformContent = {
  slides?: unknown[]
  caption?: string
  hashtags?: string[]
  duration?: number
  hookText?: string
}

export type Platform = {
  /** Unique identifier */
  id: string
  /** Semver for cache-busting when rules change */
  version: string
  /** Display name */
  name: string
  /** Supported content formats */
  formats: ContentFormat[]
  /** Dimension constraints per format */
  dimensions: Record<ContentFormat, DimensionSpec>
  /** Hard limits */
  limits: PlatformLimits
  /** Best practices / algorithm knowledge */
  rules: PlatformRules
  /** Export settings */
  export: PlatformExport

  // === Hooks (optional) ===

  /** Normalize outputs to fit platform constraints */
  normalize?: {
    caption?: (caption: string) => string
    hashtags?: (tags: string[]) => string[]
    slideCount?: (count: number) => number
  }
  /** Validate outputs — return errors and warnings */
  validate?: (content: PlatformContent) => ValidationIssue[]
  /** Score content quality (heuristic, fast) */
  score?: (content: PlatformContent) => PlatformScoreResult[]
}
