import type { Run, RunStepState } from './types.ts'
import type { StepContext, Logger } from '../steps/types.ts'
import type { ViewsConfig, PipelineDefinition, AnyStep } from '../client/types.ts'
import type { Artifact } from '../artifacts/types.ts'
import type { BrandPack } from '../brand/types.ts'
import { hash } from '../utils/hash.ts'
import { writeArtifact, readArtifact, ensureRunDir } from './artifacts.ts'
import { readCache, writeCache } from './cache.ts'
import { EventEmitter } from './events.ts'

function generateRunId(): string {
  return hash({ t: Date.now(), r: Math.random() })
}

function createLogger(stepId: string, emitter: EventEmitter): Logger {
  return {
    info: (msg) => { console.log(`[${stepId}] ${msg}`); emitter.emit({ type: 'log', level: 'info', stepId, message: msg }) },
    warn: (msg) => { console.warn(`[${stepId}] ${msg}`); emitter.emit({ type: 'log', level: 'warn', stepId, message: msg }) },
    error: (msg) => { console.error(`[${stepId}] ${msg}`); emitter.emit({ type: 'log', level: 'error', stepId, message: msg }) },
    debug: (msg) => { emitter.emit({ type: 'log', level: 'debug', stepId, message: msg }) },
  }
}

async function resolveBrand(config: ViewsConfig): Promise<BrandPack> {
  return typeof config.brand === 'string'
    ? (await import(config.brand)).default
    : config.brand
}

function createRunConfig(pipelineDef: PipelineDefinition, config: ViewsConfig, brand: BrandPack, params: Record<string, unknown>) {
  return {
    platformId: config.platform.id,
    platformVersion: config.platform.version,
    providerId: config.provider.id,
    model: '',
    temperature: 0.7,
    brandPackHash: hash(brand),
    promptPackVersions: {},
    configHash: hash({ platform: config.platform.id, provider: config.provider.id }),
  }
}

async function executeSteps(
  run: Run,
  pipelineDef: PipelineDefinition,
  config: ViewsConfig,
  brand: BrandPack,
  params: Record<string, unknown>,
  emitter: EventEmitter,
  artifacts: Map<string, Artifact>,
  startIndex: number,
): Promise<void> {
  for (let i = startIndex; i < pipelineDef.steps.length; i++) {
    const step = pipelineDef.steps[i]!
    const stepState = run.steps[i]!
    stepState.status = 'running'
    stepState.startedAt = new Date().toISOString()

    await emitter.emit({ type: 'step:start', stepId: step.id })

    try {
      // Check cache
      const cacheKey = step.cacheKey(params, {
        platform: config.platform,
        provider: config.provider,
        brand,
        promptVersion: '',
      })

      const cached = await readCache(cacheKey)
      if (cached) {
        stepState.status = 'cached'
        stepState.artifactId = cached.id
        stepState.cacheKey = cacheKey
        stepState.completedAt = new Date().toISOString()
        artifacts.set(step.id, cached)
        await emitter.emit({ type: 'step:complete', stepId: step.id, artifactId: cached.id, cached: true })
        continue
      }

      // Create step context
      const ctx: StepContext = {
        runId: run.runId,
        platform: config.platform,
        provider: config.provider,
        brand,
        config,
        getArtifact: <T>(ref: string) => {
          const art = artifacts.get(ref)
          if (!art) throw new Error(`Artifact not found: ${ref}`)
          return art as Artifact<T>
        },
        writeArtifact: <T>(type: string, data: T, files?: string[]) => {
          const artifact: Artifact<T> = {
            id: hash({ type, data, producer: { stepId: step.id, stepVersion: step.version } }),
            type,
            schemaVersion: 1,
            producer: { stepId: step.id, stepVersion: step.version },
            inputRefs: [],
            data,
            files: (files ?? []).map(f => ({ path: f, mimeType: 'application/octet-stream', sizeBytes: 0 })),
            metrics: { durationMs: 0 },
            createdAt: new Date().toISOString(),
          }
          artifacts.set(step.id, artifact)
          return artifact
        },
        emit: (event) => { emitter.emit({ ...event, stepId: step.id }) },
        log: createLogger(step.id, emitter),
      }

      const startTime = Date.now()
      const artifact = await step.run(ctx, params)
      const durationMs = Date.now() - startTime

      // Persist artifact
      await writeArtifact(
        run.runId,
        artifact.type,
        artifact.data,
        artifact.producer,
        { metrics: { ...artifact.metrics, durationMs } }
      )

      // Cache the result
      await writeCache(cacheKey, artifact)

      stepState.status = 'completed'
      stepState.artifactId = artifact.id
      stepState.cacheKey = cacheKey
      stepState.completedAt = new Date().toISOString()
      artifacts.set(step.id, artifact)

      await emitter.emit({
        type: 'step:complete',
        stepId: step.id,
        artifactId: artifact.id,
        cached: false,
        durationMs,
      })
    } catch (error) {
      stepState.status = 'failed'
      stepState.error = error instanceof Error ? error.message : String(error)
      stepState.completedAt = new Date().toISOString()

      await emitter.emit({ type: 'step:failed', stepId: step.id, error: stepState.error })

      run.status = 'failed'
      break
    }
  }
}

export async function runPipeline(
  pipelineDef: PipelineDefinition,
  config: ViewsConfig,
  params: Record<string, unknown>
): Promise<Run> {
  const runId = generateRunId()
  await ensureRunDir(runId)

  const brand = await resolveBrand(config)

  const eventsPath = `.views/runs/${runId}/events.jsonl`
  const emitter = new EventEmitter(eventsPath)

  const run: Run = {
    runId,
    pipelineId: pipelineDef.id,
    status: 'running',
    config: createRunConfig(pipelineDef, config, brand, params),
    params,
    steps: pipelineDef.steps.map((s) => ({
      stepId: s.id,
      status: 'pending' as const,
    })),
    eventsPath,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }

  await emitter.emit({ type: 'run:start', runId, pipeline: pipelineDef.id })

  const artifacts = new Map<string, Artifact>()

  await executeSteps(run, pipelineDef, config, brand, params, emitter, artifacts, 0)

  if (run.status === 'running') {
    run.status = 'completed'
  }
  run.updatedAt = new Date().toISOString()

  // Persist run metadata
  await Bun.write(`.views/runs/${runId}/run.json`, JSON.stringify(run, null, 2))
  await emitter.emit({ type: 'run:complete', runId, status: run.status })

  return run
}

/** Resume a failed pipeline run from the point of failure */
export async function resumePipeline(
  runId: string,
  pipelineDef: PipelineDefinition,
  config: ViewsConfig,
): Promise<Run> {
  // Load the previous run
  const runFile = Bun.file(`.views/runs/${runId}/run.json`)
  if (!await runFile.exists()) {
    throw new Error(`Run not found: ${runId}`)
  }
  const previousRun: Run = JSON.parse(await runFile.text())

  if (previousRun.status !== 'failed') {
    throw new Error(`Run ${runId} is not in failed state (status: ${previousRun.status})`)
  }

  const brand = await resolveBrand(config)

  const eventsPath = previousRun.eventsPath
  const emitter = new EventEmitter(eventsPath)

  await emitter.emit({ type: 'run:resume', runId })

  // Find the first failed/pending step to resume from
  let resumeFromIndex = previousRun.steps.findIndex(
    s => s.status === 'failed' || s.status === 'pending'
  )
  if (resumeFromIndex === -1) {
    resumeFromIndex = previousRun.steps.length // All done
  }

  // Rebuild artifacts map from cached/completed steps
  const artifacts = new Map<string, Artifact>()
  for (let i = 0; i < resumeFromIndex; i++) {
    const stepState = previousRun.steps[i]!
    if (stepState.cacheKey) {
      const cached = await readCache(stepState.cacheKey)
      if (cached) {
        artifacts.set(stepState.stepId, cached)
      }
    }
  }

  // Reset failed/pending steps
  for (let i = resumeFromIndex; i < previousRun.steps.length; i++) {
    previousRun.steps[i]!.status = 'pending'
    previousRun.steps[i]!.error = undefined
    previousRun.steps[i]!.artifactId = undefined
    previousRun.steps[i]!.startedAt = undefined
    previousRun.steps[i]!.completedAt = undefined
  }

  previousRun.status = 'running'

  await executeSteps(
    previousRun,
    pipelineDef,
    config,
    brand,
    previousRun.params,
    emitter,
    artifacts,
    resumeFromIndex,
  )

  if (previousRun.status === 'running') {
    previousRun.status = 'completed'
  }
  previousRun.updatedAt = new Date().toISOString()

  // Persist updated run metadata
  await Bun.write(`.views/runs/${runId}/run.json`, JSON.stringify(previousRun, null, 2))
  await emitter.emit({ type: 'run:complete', runId, status: previousRun.status })

  return previousRun
}
