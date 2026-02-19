import type { Platform } from '../platforms/types.ts'
import type { Provider } from '../providers/types.ts'
import type { BrandPack } from '../brand/types.ts'
import type { Step } from '../steps/types.ts'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyStep = Step<any, any>

export type PipelineBuilder = {
  step: (step: AnyStep) => PipelineBuilder
  /** Internal: returns the ordered list of steps */
  _steps: () => AnyStep[]
}

export type PipelineDefinition = {
  id: string
  steps: AnyStep[]
}

export type ViewsConfig = {
  platform: Platform
  provider: Provider
  brand: BrandPack | string
  pipelines?: Record<string, PipelineDefinition>
}

export type ViewsClient<TExtended = {}> = {
  config: ViewsConfig
  platform: Platform
  provider: Provider
  brand: BrandPack
  extend: <T extends Record<string, unknown>>(
    decorator: (client: ViewsClient) => T
  ) => ViewsClient<TExtended & T>
} & TExtended
