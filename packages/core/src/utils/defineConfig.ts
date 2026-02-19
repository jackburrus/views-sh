import type { ViewsConfig } from '../client/types.ts'
import type { AnyStep, PipelineDefinition, PipelineBuilder } from '../client/types.ts'

export function defineViews(config: ViewsConfig): ViewsConfig {
  return config
}

export function pipeline(
  id: string,
  build: (p: PipelineBuilder) => PipelineBuilder
): PipelineDefinition {
  const steps: AnyStep[] = []
  const builder: PipelineBuilder = {
    step(s: AnyStep) {
      steps.push(s)
      return builder
    },
    _steps() {
      return steps
    },
  }
  build(builder)
  return { id, steps }
}
