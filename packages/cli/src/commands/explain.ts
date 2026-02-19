import { defineCommand } from 'citty'
import * as p from '@clack/prompts'

export const explainCommand = defineCommand({
  meta: {
    name: 'explain',
    description: 'Explain how an artifact was produced',
  },
  args: {
    ref: {
      type: 'positional',
      description: 'Artifact reference (runId or runId:stepId)',
      required: true,
    },
    json: {
      type: 'boolean',
      description: 'Output JSON',
      default: false,
    },
  },
  async run({ args }) {
    const ref = args.ref
    const [runId, stepId] = ref.includes(':') ? ref.split(':') : [ref, undefined]

    // Load run
    const runPath = `.views/runs/${runId}/run.json`
    const runFile = Bun.file(runPath)
    if (!await runFile.exists()) {
      p.log.error(`Run not found: ${runId}`)
      process.exit(1)
    }
    const run = await runFile.json()

    // Load events
    const eventsPath = `.views/runs/${runId}/events.jsonl`
    const eventsFile = Bun.file(eventsPath)
    let events: Array<Record<string, unknown>> = []
    if (await eventsFile.exists()) {
      events = (await eventsFile.text()).trim().split('\n').filter(Boolean).map(line => JSON.parse(line))
    }

    if (args.json) {
      const explanation: Record<string, unknown> = {
        runId: run.runId,
        pipeline: run.pipelineId,
        status: run.status,
        config: run.config,
        params: run.params,
      }

      if (stepId) {
        const step = run.steps.find((s: { stepId: string }) => s.stepId === stepId)
        const stepEvents = events.filter(e => e.stepId === stepId)
        explanation.step = step
        explanation.events = stepEvents

        // Load artifact if it exists
        if (step?.artifactId) {
          const artifactsDir = `.views/runs/${runId}/artifacts`
          const glob = new Bun.Glob(`*-${step.artifactId}.json`)
          for await (const file of glob.scan(artifactsDir)) {
            const artifact = await Bun.file(`${artifactsDir}/${file}`).json()
            explanation.artifact = artifact
          }
        }

        // Find scoring events
        const scoreEvents = events.filter(e => e.type === 'eval:score' || e.type === 'eval:scores')
        if (scoreEvents.length > 0) explanation.scoring = scoreEvents

        // Find lint/normalize events
        const lintEvents = events.filter(e =>
          typeof e.type === 'string' && (e.type.startsWith('lint') || e.type.startsWith('normalize'))
        )
        if (lintEvents.length > 0) explanation.lintChanges = lintEvents
      } else {
        explanation.steps = run.steps
        explanation.events = events
      }

      console.log(JSON.stringify(explanation, null, 2))
      return
    }

    // Pretty output
    p.intro(`views explain ${ref}`)

    p.log.info(`Pipeline: ${run.pipelineId}`)
    p.log.info(`Status: ${run.status}`)
    p.log.info(`Platform: ${run.config.platformId} v${run.config.platformVersion}`)
    p.log.info(`Provider: ${run.config.providerId}`)
    p.log.info(`Created: ${run.createdAt}`)

    if (run.params.topic) {
      p.log.info(`Topic: "${run.params.topic}"`)
    }

    console.log('')
    p.log.info('Execution timeline:')

    const targetSteps = stepId
      ? run.steps.filter((s: { stepId: string }) => s.stepId === stepId)
      : run.steps

    for (const step of targetSteps) {
      const s = step as {
        stepId: string
        status: string
        artifactId?: string
        cacheKey?: string
        startedAt?: string
        completedAt?: string
        error?: string
      }
      const statusIcon = s.status === 'completed' ? 'ok' :
                          s.status === 'cached' ? 'cached' :
                          s.status === 'failed' ? 'FAIL' : '...'

      const duration = s.startedAt && s.completedAt
        ? `${new Date(s.completedAt).getTime() - new Date(s.startedAt).getTime()}ms`
        : ''

      p.log.info(`  [${statusIcon}] ${s.stepId} ${duration}`)

      if (s.cacheKey && s.status === 'cached') {
        p.log.info(`        Cache hit: ${s.cacheKey}`)
      }
      if (s.artifactId) {
        p.log.info(`        Artifact: ${s.artifactId}`)
      }
      if (s.error) {
        p.log.error(`        Error: ${s.error}`)
      }

      // Show step events
      const stepEvents = events.filter(e => e.stepId === s.stepId)
      const providerCalls = stepEvents.filter(e => e.type === 'provider:call')
      const scoreEvts = stepEvents.filter(e => e.type === 'eval:score' || e.type === 'eval:scores')
      const logEvts = stepEvents.filter(e => e.type === 'log' && e.level !== 'debug')

      if (providerCalls.length > 0) {
        for (const call of providerCalls) {
          p.log.info(`        Provider: ${call.provider} ${call.model} (${call.inputTokens}→${call.outputTokens} tokens)`)
        }
      }

      if (scoreEvts.length > 0) {
        for (const evt of scoreEvts) {
          if (evt.type === 'eval:score') {
            p.log.info(`        Score: ${evt.data && typeof evt.data === 'object' ? JSON.stringify(evt.data) : ''}`)
          }
        }
      }

      for (const log of logEvts) {
        if (log.level === 'warn') p.log.warn(`        ${log.message}`)
        else if (log.level === 'error') p.log.error(`        ${log.message}`)
      }
    }

    // Cost summary
    const providerEvents = events.filter(e => e.type === 'provider:call')
    if (providerEvents.length > 0) {
      const totalInput = providerEvents.reduce((sum, e) => sum + (Number(e.inputTokens) || 0), 0)
      const totalOutput = providerEvents.reduce((sum, e) => sum + (Number(e.outputTokens) || 0), 0)
      console.log('')
      p.log.info(`Tokens: ${totalInput} input, ${totalOutput} output`)
    }

    p.outro('')
  },
})
