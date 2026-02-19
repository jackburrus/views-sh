import type { z } from 'zod'
import type { Artifact } from '../artifacts/types.ts'
import type { Platform } from '../platforms/types.ts'
import type { Provider } from '../providers/types.ts'
import type { BrandPack } from '../brand/types.ts'
import type { ViewsConfig } from '../client/types.ts'

export type StepEvent = {
  type: string
  data: Record<string, unknown>
  timestamp: string
}

export type Logger = {
  info: (msg: string) => void
  warn: (msg: string) => void
  error: (msg: string) => void
  debug: (msg: string) => void
}

export type StepContext = {
  runId: string
  platform: Platform
  provider: Provider
  brand: BrandPack
  config: ViewsConfig
  /** Read artifacts from previous steps */
  getArtifact: <T>(ref: string) => Artifact<T>
  /** Write an artifact */
  writeArtifact: <T>(type: string, data: T, files?: string[]) => Artifact<T>
  /** Emit a structured event */
  emit: (event: StepEvent) => void
  /** Logger */
  log: Logger
}

export type Step<TInput = unknown, TOutput = unknown> = {
  /** Unique step identifier */
  id: string
  /** Step version (for cache busting) */
  version: string
  /** Zod schema for input validation */
  inputSchema: z.ZodSchema<TInput>
  /** Zod schema for output validation */
  outputSchema: z.ZodSchema<TOutput>
  /** Generate a cache key from inputs + config */
  cacheKey: (
    inputs: TInput,
    config: {
      platform: Platform
      provider: Provider
      brand: BrandPack
      promptVersion: string
    }
  ) => string
  /** Execute the step */
  run: (ctx: StepContext, inputs: TInput) => Promise<Artifact<TOutput>>
}
