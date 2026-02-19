import { defineCommand } from 'citty'
import * as p from '@clack/prompts'
import { loadConfig } from '../utils/config.ts'

export const lintCommand = defineCommand({
  meta: {
    name: 'lint',
    description: 'Lint content against platform constraints',
  },
  args: {
    file: {
      type: 'positional',
      description: 'JSON file to lint',
      required: false,
    },
    run: {
      type: 'string',
      description: 'Run ID to lint',
    },
    fix: {
      type: 'boolean',
      description: 'Auto-normalize fixable issues',
      default: false,
    },
    json: {
      type: 'boolean',
      description: 'Output JSON',
      default: false,
    },
  },
  async run({ args }) {
    const { lint, lintAndNormalize } = await import('views')
    const config = await loadConfig()
    if (!config) {
      p.log.error('No views.config.ts found. Run: views init')
      process.exit(1)
    }

    const brand = typeof config.brand === 'string'
      ? undefined
      : config.brand

    let content: Record<string, unknown>

    if (args.run) {
      const artifactsDir = `.views/runs/${args.run}/artifacts`
      const glob = new Bun.Glob('*.json')
      content = {}
      try {
        for await (const file of glob.scan(artifactsDir)) {
          const artifact = await Bun.file(`${artifactsDir}/${file}`).json()
          Object.assign(content, artifact.data)
        }
      } catch {
        if (!args.json) p.log.error(`Run not found: ${args.run}`)
        else console.error(JSON.stringify({ error: `Run not found: ${args.run}` }))
        process.exit(1)
      }
    } else if (args.file) {
      content = await Bun.file(args.file).json()
    } else if (!process.stdin.isTTY) {
      const stdinText = await Bun.file('/dev/stdin').text()
      content = JSON.parse(stdinText.trim())
    } else {
      if (!args.json) p.log.error('Provide --run <runId>, a file path, or pipe JSON to stdin')
      else console.error(JSON.stringify({ error: 'No input provided' }))
      process.exit(1)
      return
    }

    if (args.fix) {
      const { result, changes } = lintAndNormalize(content, config.platform, brand)

      if (args.json) {
        console.log(JSON.stringify({ ...result, changes }, null, 2))
        return
      }

      p.intro('views lint --fix')

      for (const change of changes) {
        p.log.warn(`Fixed: ${change}`)
      }
      printLintResult(result)

      p.outro(result.errors.length === 0 ? 'Clean!' : `${result.errors.length} remaining error(s)`)
    } else {
      const result = lint(content, config.platform, brand)

      if (args.json) {
        console.log(JSON.stringify(result, null, 2))
        return
      }

      p.intro('views lint')
      printLintResult(result)

      const total = result.errors.length + result.warnings.length
      if (total === 0) {
        p.outro('All checks passed!')
      } else {
        p.outro(`${result.errors.length} error(s), ${result.warnings.length} warning(s)`)
      }
    }
  },
})

function printLintResult(result: { errors: Array<{ field: string; message: string }>; warnings: Array<{ field: string; message: string }>; passed: string[] }) {
  for (const check of result.passed) {
    p.log.success(check)
  }
  for (const issue of result.warnings) {
    p.log.warn(`${issue.field}: ${issue.message}`)
  }
  for (const issue of result.errors) {
    p.log.error(`${issue.field}: ${issue.message}`)
  }
}
