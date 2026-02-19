import { z } from 'zod'
import type { Provider } from '../providers/types.ts'
import type { Evaluator, ScoreResult } from './types.ts'

const evalScoreSchema = z.object({
  scores: z.array(z.object({
    metric: z.string(),
    score: z.number().min(1).max(10),
    max: z.number(),
    note: z.string().optional(),
  })),
})

/**
 * LLM judge evaluator — uses a provider to score content quality.
 * Slower and costs tokens, but produces higher quality assessments.
 */
export const llmJudgeEvaluator = (provider: Provider): Evaluator => ({
  id: 'llm-judge',

  async evaluate(content: unknown, ctx) {
    const rubric = [
      'hook-quality: Does the first slide create curiosity or urgency? (1-10)',
      'value-density: Does each slide deliver a distinct insight? (1-10)',
      'brand-alignment: Does the voice match the brand description? (1-10)',
      'cta-effectiveness: Is the final slide actionable and on-brand? (1-10)',
      'platform-fit: Does it respect platform constraints and conventions? (1-10)',
      'overall-quality: Overall content quality and polish (1-10)',
    ]

    const result = await provider.structured({
      schema: evalScoreSchema,
      system: `You are a content quality judge for ${ctx.platform.name}.

Evaluate the following content strictly and fairly on these criteria:
${rubric.map(r => `- ${r}`).join('\n')}

${ctx.brand.voice ? `Brand voice: ${ctx.brand.voice}` : ''}
${ctx.brand.tone ? `Brand tone: ${ctx.brand.tone}` : ''}
${ctx.brand.taboo?.length ? `Taboo words: ${ctx.brand.taboo.join(', ')}` : ''}

For each metric, provide:
- metric: the metric name (e.g. "hook-quality")
- score: 1-10 integer
- max: always 10
- note: brief explanation of the score

Be honest. A 7 is good. An 8 is very good. 9-10 is exceptional. Don't inflate scores.`,
      messages: [
        { role: 'user', content: JSON.stringify(content, null, 2) },
      ],
      temperature: 0.3,
    })

    return result.data.scores as ScoreResult[]
  },
})
