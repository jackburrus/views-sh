export type Artifact<T = unknown> = {
  /** Content-addressed ID (hash of type + data + producer) */
  id: string
  /** Artifact type identifier, e.g. 'views.slideshow.v1' */
  type: string
  /** Schema version for forward compat */
  schemaVersion: number
  /** Which step produced this */
  producer: {
    stepId: string
    stepVersion: string
  }
  /** References to input artifact IDs */
  inputRefs: string[]
  /** The actual structured data */
  data: T
  /** Files written (paths, mime types, sizes) */
  files: Array<{
    path: string
    mimeType: string
    sizeBytes: number
  }>
  /** Metrics from production */
  metrics: {
    tokenUsage?: { input: number; output: number }
    costEstimate?: number
    durationMs: number
    renderTimeMs?: number
    providerRequestId?: string
  }
  /** Prompt version used (for reproducibility) */
  promptRef?: {
    id: string
    version: string
    hash: string
  }
  /** Timestamp */
  createdAt: string
}
