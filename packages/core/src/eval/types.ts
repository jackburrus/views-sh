import type { Platform } from '../platforms/types.ts'
import type { BrandPack } from '../brand/types.ts'

export type ScoreResult = {
  metric: string
  score: number
  max: number
  note?: string
}

export type EvalResult = {
  variantId: string
  scores: ScoreResult[]
  totalScore: number
  maxPossible: number
}

export type Evaluator = {
  id: string
  /** Run evaluation on content */
  evaluate: (content: unknown, ctx: {
    platform: Platform
    brand: BrandPack
  }) => Promise<ScoreResult[]>
}
