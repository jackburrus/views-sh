import { defineCommand } from 'citty'
import * as p from '@clack/prompts'
import { loadConfig } from '../utils/config.ts'

export const resumeCommand = defineCommand({
  meta: {
    name: 'resume',
    description: 'Resume a failed pipeline run',
  },
  args: {
    runId: {
      type: 'positional',
      description: 'Run ID to resume',
      required: true,
    },
    json: {
      type: 'boolean',
      description: 'Output JSON instead of TUI',
      default: false,
    },
  },
  async run({ args }) {
    const { resumePipeline } = await import('views')

    if (!args.json) p.intro(`views resume ${args.runId}`)

    const config = await loadConfig()
    if (!config) {
      p.log.error('No views.config.ts found. Run: views init')
      process.exit(1)
    }

    // Load the previous run to get pipeline info
    const runFile = Bun.file(`.views/runs/${args.runId}/run.json`)
    if (!await runFile.exists()) {
      p.log.error(`Run not found: ${args.runId}`)
      p.log.info('Check available runs with: views inspect')
      process.exit(1)
    }

    const previousRun = JSON.parse(await runFile.text())
    const pipelineDef = config.pipelines?.[previousRun.pipelineId]
    if (!pipelineDef) {
      p.log.error(`Pipeline "${previousRun.pipelineId}" not found in views.config.ts`)
      process.exit(1)
    }

    if (previousRun.status !== 'failed') {
      p.log.warn(`Run ${args.runId} is not in failed state (status: ${previousRun.status})`)
      process.exit(1)
    }

    const failedStep = previousRun.steps.find((s: any) => s.status === 'failed')

    if (!args.json) {
      const s = p.spinner()
      s.start(`Resuming from step: ${failedStep?.stepId ?? 'unknown'}`)

      try {
        const run = await resumePipeline(args.runId, pipelineDef, config)
        s.stop(`Pipeline ${run.status}`)

        if (run.status === 'completed') {
          p.log.success(`Run ${run.runId} completed`)
          for (const step of run.steps) {
            const icon = step.status === 'completed' ? 'completed' :
                         step.status === 'cached' ? 'cached' :
                         step.status === 'failed' ? 'failed' : 'pending'
            p.log.info(`  ${icon} ${step.stepId} ${step.artifactId ? `→ ${step.artifactId}` : ''}`)
          }
        } else {
          const failed = run.steps.find(s => s.status === 'failed')
          if (failed) {
            p.log.error(`Step "${failed.stepId}" failed: ${failed.error}`)
          }
        }

        p.outro(`Inspect with: views inspect ${run.runId}`)
      } catch (error) {
        s.stop('Resume failed')
        p.log.error(error instanceof Error ? error.message : String(error))
        process.exit(1)
      }
    } else {
      const run = await resumePipeline(args.runId, pipelineDef, config)
      console.log(JSON.stringify(run, null, 2))
    }
  },
})
