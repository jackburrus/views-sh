import { defineCommand } from 'citty'
import * as p from '@clack/prompts'

export const inspectCommand = defineCommand({
  meta: {
    name: 'inspect',
    description: 'Inspect a run or artifact',
  },
  args: {
    ref: {
      type: 'positional',
      description: 'Run ID or artifact reference (runId:stepId)',
      required: true,
    },
    json: {
      type: 'boolean',
      description: 'Output raw JSON',
      default: false,
    },
  },
  async run({ args }) {
    const ref = args.ref
    const [runId, stepId] = ref.includes(':') ? ref.split(':') : [ref, undefined]

    // Try to read the run
    const runPath = `.views/runs/${runId}/run.json`
    const runFile = Bun.file(runPath)

    if (!await runFile.exists()) {
      if (!args.json) {
        p.log.error(`Run not found: ${runId}`)
        p.log.info('Check .views/runs/ for available runs')
      } else {
        console.error(JSON.stringify({ error: `Run not found: ${runId}` }))
      }
      process.exit(1)
    }

    const run = await runFile.json()

    if (stepId) {
      // Inspect a specific step's artifact
      const step = run.steps.find((s: { stepId: string }) => s.stepId === stepId)
      if (!step) {
        if (!args.json) p.log.error(`Step "${stepId}" not found in run ${runId}`)
        else console.error(JSON.stringify({ error: `Step not found: ${stepId}` }))
        process.exit(1)
      }

      if (!step.artifactId) {
        if (!args.json) p.log.warn(`Step "${stepId}" has no artifact (status: ${step.status})`)
        else console.log(JSON.stringify({ step }))
        return
      }

      // Find the artifact file
      const artifactsDir = `.views/runs/${runId}/artifacts`
      const glob = new Bun.Glob(`*-${step.artifactId}.json`)
      for await (const file of glob.scan(artifactsDir)) {
        const artifact = await Bun.file(`${artifactsDir}/${file}`).json()
        if (args.json) {
          console.log(JSON.stringify(artifact, null, 2))
        } else {
          p.intro(`views inspect ${ref}`)
          p.log.info(`Artifact: ${artifact.id}`)
          p.log.info(`Type: ${artifact.type}`)
          p.log.info(`Producer: ${artifact.producer.stepId}@${artifact.producer.stepVersion}`)
          p.log.info(`Created: ${artifact.createdAt}`)
          if (artifact.metrics?.durationMs) {
            p.log.info(`Duration: ${artifact.metrics.durationMs}ms`)
          }
          if (artifact.metrics?.tokenUsage) {
            p.log.info(`Tokens: ${artifact.metrics.tokenUsage.input} in / ${artifact.metrics.tokenUsage.output} out`)
          }
          console.log('\nData:')
          console.log(JSON.stringify(artifact.data, null, 2))
          p.outro('')
        }
        return
      }

      if (!args.json) p.log.error(`Artifact file not found for ${step.artifactId}`)
    } else {
      // Inspect the whole run
      if (args.json) {
        console.log(JSON.stringify(run, null, 2))
      } else {
        p.intro(`views inspect ${runId}`)
        p.log.info(`Pipeline: ${run.pipelineId}`)
        p.log.info(`Status: ${run.status}`)
        p.log.info(`Created: ${run.createdAt}`)
        p.log.info(`Platform: ${run.config.platformId}`)
        p.log.info(`Provider: ${run.config.providerId}`)
        console.log('')
        p.log.info('Steps:')
        for (const step of run.steps) {
          const status = step.status === 'completed' ? '  ok' :
                         step.status === 'cached' ? '  cached' :
                         step.status === 'failed' ? '  FAIL' : '  ...'
          const artifact = step.artifactId ? ` → ${step.artifactId}` : ''
          const error = step.error ? ` (${step.error})` : ''
          p.log.info(`  ${status} ${step.stepId}${artifact}${error}`)
        }
        p.outro('')
      }
    }
  },
})
