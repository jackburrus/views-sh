import { z } from 'zod'
import { defineStep } from './defineStep.ts'
import { hash } from '../utils/hash.ts'
import type { Evaluator, EvalResult, ScoreResult } from '../eval/types.ts'
import { heuristicEvaluator } from '../eval/heuristic.ts'
import { llmJudgeEvaluator } from '../eval/llmJudge.ts'
import type { Artifact } from '../artifacts/types.ts'

const scoreInputSchema = z.object({
  topic: z.string().optional(),
  variants: z.number().optional(),
  pick: z.number().optional(),
})

export type ScoreStepOptions = {
  /** Which evaluators to run. Defaults to ['heuristic'] */
  evaluators?: Array<'heuristic' | 'llm-judge'>
  /** How many top variants to pick. Defaults to 1 */
  pick?: number
}

export const score = (opts?: ScoreStepOptions) =>
  defineStep({
    id: 'score',
    version: '1',
    inputSchema: scoreInputSchema,
    outputSchema: z.any(),

    cacheKey: (inputs, config) =>
      hash({
        step: 'score',
        inputs,
        evaluators: opts?.evaluators ?? ['heuristic'],
        pick: opts?.pick ?? 1,
        platform: config.platform.id,
      }),

    async run(ctx, inputs) {
      // Resolve evaluators
      const evaluatorIds = opts?.evaluators ?? ['heuristic']
      const evaluators: Evaluator[] = evaluatorIds.map(id => {
        if (id === 'heuristic') return heuristicEvaluator
        if (id === 'llm-judge') return llmJudgeEvaluator(ctx.provider)
        throw new Error(`Unknown evaluator: ${id}`)
      })

      // Find variant artifacts from previous steps
      // Look for slideshow-variants artifact first, then individual slideshow
      let variants: Artifact[] = []

      try {
        const variantsArtifact = ctx.getArtifact<{
          variants: string[]
          count: number
        }>('slideshow')

        if (variantsArtifact.type === 'views.slideshow-variants.v1') {
          // Multi-variant: resolve each variant ID
          // For now, the variants are stored by the step context,
          // so we'll work with what's available
          ctx.log.info(`Found ${variantsArtifact.data.count} variants to score`)
          variants = [variantsArtifact] // Score the variants artifact itself
        } else {
          // Single variant
          variants = [variantsArtifact]
        }
      } catch {
        ctx.log.warn('No slideshow artifact found, scoring inputs directly')
        // If no slideshow artifact, try to score whatever we have
      }

      if (variants.length === 0) {
        ctx.log.warn('No variants to score')
        return ctx.writeArtifact('views.score.v1', {
          allResults: [],
          picked: [],
        })
      }

      // Score each variant
      const results: EvalResult[] = []

      for (const variant of variants) {
        ctx.log.info(`Scoring variant ${variant.id}`)

        const allScores: ScoreResult[] = []

        for (const evaluator of evaluators) {
          ctx.log.info(`  Running evaluator: ${evaluator.id}`)
          const scores = await evaluator.evaluate(variant.data, {
            platform: ctx.platform,
            brand: ctx.brand,
          })
          allScores.push(...scores)

          ctx.emit({
            type: 'eval:scores',
            data: { evaluator: evaluator.id, variantId: variant.id, scores },
            timestamp: new Date().toISOString(),
          })
        }

        const totalScore = allScores.reduce((sum, s) => sum + s.score, 0)
        const maxPossible = allScores.reduce((sum, s) => sum + s.max, 0)

        results.push({
          variantId: variant.id,
          scores: allScores,
          totalScore,
          maxPossible,
        })

        ctx.emit({
          type: 'eval:score',
          data: { variantId: variant.id, totalScore, maxPossible },
          timestamp: new Date().toISOString(),
        })
      }

      // Sort by total score (highest first) and pick top N
      results.sort((a, b) => b.totalScore - a.totalScore)
      const pickCount = opts?.pick ?? (inputs as Record<string, unknown>).pick as number ?? 1
      const picked = results.slice(0, pickCount)

      ctx.log.info(`Picked ${picked.length} of ${results.length} variant(s)`)
      for (const p of picked) {
        const pct = Math.round((p.totalScore / p.maxPossible) * 100)
        ctx.log.info(`  ${p.variantId}: ${p.totalScore}/${p.maxPossible} (${pct}%)`)
      }

      return ctx.writeArtifact('views.score.v1', {
        allResults: results,
        picked: picked.map(p => p.variantId),
      })
    },
  })
