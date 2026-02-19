import { defineCommand } from 'citty'
import * as p from '@clack/prompts'
import { loadConfig } from '../utils/config.ts'

export const runCommand = defineCommand({
  meta: {
    name: 'run',
    description: 'Run a pipeline',
  },
  args: {
    pipeline: {
      type: 'positional',
      description: 'Pipeline name to run',
      required: true,
    },
    topic: {
      type: 'string',
      description: 'Topic for content generation',
    },
    variants: {
      type: 'string',
      description: 'Number of variants to generate',
      default: '1',
    },
    pick: {
      type: 'string',
      description: 'Number of top variants to keep',
      default: '1',
    },
    json: {
      type: 'boolean',
      description: 'Output JSON instead of TUI',
      default: false,
    },
  },
  async run({ args }) {
    const { runPipeline } = await import('views')

    if (!args.json) p.intro(`views run ${args.pipeline}`)

    const config = await loadConfig()
    if (!config) {
      p.log.error('No views.config.ts found. Run: views init')
      process.exit(1)
    }

    const pipelineDef = config.pipelines?.[args.pipeline]
    if (!pipelineDef) {
      p.log.error(`Pipeline "${args.pipeline}" not found in views.config.ts`)
      const available = Object.keys(config.pipelines ?? {})
      if (available.length) {
        p.log.info(`Available pipelines: ${available.join(', ')}`)
      }
      process.exit(1)
    }

    const params: Record<string, unknown> = {
      topic: args.topic,
      variants: parseInt(args.variants, 10),
      pick: parseInt(args.pick, 10),
    }

    if (!args.json) {
      const s = p.spinner()
      s.start(`Running pipeline: ${args.pipeline}`)

      try {
        const run = await runPipeline(pipelineDef, config, params)
        s.stop(`Pipeline ${run.status}`)

        if (run.status === 'completed') {
          p.log.success(`Run ID: ${run.runId}`)
          for (const step of run.steps) {
            const icon = step.status === 'completed' ? 'completed' :
                         step.status === 'cached' ? 'cached' :
                         step.status === 'failed' ? 'failed' : 'pending'
            p.log.info(`  ${icon} ${step.stepId} ${step.artifactId ? `→ ${step.artifactId}` : ''}`)
          }
        } else {
          const failedStep = run.steps.find(s => s.status === 'failed')
          if (failedStep) {
            p.log.error(`Step "${failedStep.stepId}" failed: ${failedStep.error}`)
          }
        }

        p.outro(`Inspect with: views inspect ${run.runId}`)
      } catch (error) {
        s.stop('Pipeline failed')
        p.log.error(error instanceof Error ? error.message : String(error))
        process.exit(1)
      }
    } else {
      const run = await runPipeline(pipelineDef, config, params)
      console.log(JSON.stringify(run, null, 2))
    }
  },
})
