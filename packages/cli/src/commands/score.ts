import { defineCommand } from 'citty'
import * as p from '@clack/prompts'
import { loadConfig } from '../utils/config.ts'

export const scoreCommand = defineCommand({
  meta: {
    name: 'score',
    description: 'Score content against platform heuristics',
  },
  args: {
    file: {
      type: 'positional',
      description: 'JSON file to score',
      required: false,
    },
    run: {
      type: 'string',
      description: 'Run ID to score artifacts from',
    },
    evaluators: {
      type: 'string',
      description: 'Evaluators to use (comma-separated: heuristic,llm-judge)',
      default: 'heuristic',
    },
    json: {
      type: 'boolean',
      description: 'Output JSON',
      default: false,
    },
  },
  async run({ args }) {
    const { heuristicEvaluator, llmJudgeEvaluator } = await import('views')
    const config = await loadConfig()
    if (!config) {
      p.log.error('No views.config.ts found. Run: views init')
      process.exit(1)
    }

    // Load content to score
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
        p.log.error(`Run not found: ${args.run}`)
        process.exit(1)
      }
    } else if (args.file) {
      content = await Bun.file(args.file).json()
    } else if (!process.stdin.isTTY) {
      const stdinText = await Bun.file('/dev/stdin').text()
      content = JSON.parse(stdinText.trim())
    } else {
      p.log.error('Provide --run <runId>, a file path, or pipe JSON to stdin')
      process.exit(1)
      return
    }

    const evaluatorIds = args.evaluators.split(',').map(s => s.trim())
    const evaluators = evaluatorIds.map(id => {
      if (id === 'heuristic') return heuristicEvaluator
      if (id === 'llm-judge') return llmJudgeEvaluator(config.provider)
      throw new Error(`Unknown evaluator: ${id}`)
    })

    const allScores = []
    for (const evaluator of evaluators) {
      const scores = await evaluator.evaluate(content, {
        platform: config.platform,
        brand: typeof config.brand === 'string'
          ? { voice: '', tone: '', visual: { colors: { primary: '#000', background: '#000', text: '#fff' }, fonts: { heading: 'sans-serif', body: 'sans-serif' } } }
          : config.brand,
      })
      allScores.push(...scores)
    }

    const totalScore = allScores.reduce((sum, s) => sum + s.score, 0)
    const maxPossible = allScores.reduce((sum, s) => sum + s.max, 0)
    const pct = maxPossible > 0 ? Math.round((totalScore / maxPossible) * 100) : 0

    if (args.json) {
      console.log(JSON.stringify({ scores: allScores, totalScore, maxPossible, percentage: pct }, null, 2))
      return
    }

    p.intro('views score')

    for (const s of allScores) {
      const bar = '█'.repeat(s.score) + '░'.repeat(s.max - s.score)
      const icon = s.score >= s.max * 0.8 ? 'success' : s.score >= s.max * 0.5 ? 'warn' : 'error'
      if (icon === 'success') p.log.success(`${bar} ${s.score}/${s.max} ${s.metric}${s.note ? ` — ${s.note}` : ''}`)
      else if (icon === 'warn') p.log.warn(`${bar} ${s.score}/${s.max} ${s.metric}${s.note ? ` — ${s.note}` : ''}`)
      else p.log.error(`${bar} ${s.score}/${s.max} ${s.metric}${s.note ? ` — ${s.note}` : ''}`)
    }

    console.log('')
    p.log.info(`Total: ${totalScore}/${maxPossible} (${pct}%)`)
    p.outro('')
  },
})
