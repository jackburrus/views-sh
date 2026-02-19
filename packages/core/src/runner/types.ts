export type RunStatus = 'running' | 'completed' | 'failed' | 'partial'

export type StepStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cached'

export type RunStepState = {
  stepId: string
  status: StepStatus
  artifactId?: string
  cacheKey?: string
  error?: string
  startedAt?: string
  completedAt?: string
}

export type RunConfig = {
  platformId: string
  platformVersion: string
  providerId: string
  model: string
  temperature: number
  brandPackHash: string
  promptPackVersions: Record<string, string>
  configHash: string
  gitSha?: string
}

export type Run = {
  runId: string
  pipelineId: string
  status: RunStatus
  /** Full snapshot of config at execution time */
  config: RunConfig
  /** Input params (topic, variants, etc.) */
  params: Record<string, unknown>
  /** Step execution status */
  steps: RunStepState[]
  /** JSONL event log path */
  eventsPath: string
  createdAt: string
  updatedAt: string
}
