import { test, expect } from 'bun:test'
import { heuristicEvaluator } from './heuristic.ts'
import { tiktok } from '../platforms/tiktok.ts'
import type { BrandPack } from '../brand/types.ts'

const testBrand: BrandPack = {
  voice: 'Casual',
  tone: 'friendly',
  taboo: ['hustle', 'grind', '10x'],
  formatting: { emojis: false },
  visual: { colors: { primary: '#000', background: '#000', text: '#fff' }, fonts: { heading: 'Inter', body: 'Inter' } },
}

const goodContent = {
  hookText: 'Stop making these 5 mistakes',
  slides: [
    { heading: 'The Hook', body: 'Most people get this wrong every day' },
    { heading: 'Mistake 1', body: 'Not warming up properly before heavy lifts' },
    { heading: 'Mistake 2', body: 'Going too heavy too fast' },
    { heading: 'Mistake 3', body: 'Ignoring form for reps' },
    { heading: 'The Fix', body: 'Start light, build form first' },
    { heading: 'Follow', body: 'Save this for your next workout' },
  ],
  caption: 'I see these mistakes every single day at the gym. The worst part? Most people have no idea they\'re holding themselves back.',
  hashtags: ['kettlebell', 'fitness', 'workout'],
}

test('heuristic evaluator scores good content well', async () => {
  const scores = await heuristicEvaluator.evaluate(goodContent, {
    platform: tiktok(),
    brand: testBrand,
  })

  expect(scores.length).toBeGreaterThan(0)

  const total = scores.reduce((s, r) => s + r.score, 0)
  const max = scores.reduce((s, r) => s + r.max, 0)
  const pct = total / max

  // Good content should score above 60%
  expect(pct).toBeGreaterThan(0.6)
})

test('heuristic evaluator catches long hooks', async () => {
  const longHook = {
    ...goodContent,
    hookText: 'This is a really long hook that goes on and on and has way too many words and will definitely not grab attention quickly because it takes forever to read',
  }

  const scores = await heuristicEvaluator.evaluate(longHook, {
    platform: tiktok(),
    brand: testBrand,
  })

  const hookBrevity = scores.find(s => s.metric === 'hook-brevity')
  expect(hookBrevity).toBeDefined()
  expect(hookBrevity!.score).toBeLessThanOrEqual(4)
})

test('heuristic evaluator catches brand taboo violations', async () => {
  const tabooContent = {
    ...goodContent,
    caption: 'Time to hustle and grind your way to a 10x physique!',
  }

  const scores = await heuristicEvaluator.evaluate(tabooContent, {
    platform: tiktok(),
    brand: testBrand,
  })

  const tabooScore = scores.find(s => s.metric === 'brand-taboo')
  expect(tabooScore).toBeDefined()
  expect(tabooScore!.score).toBeLessThan(10)
  expect(tabooScore!.note).toContain('hustle')
})

test('heuristic evaluator scores hook strength', async () => {
  const questionHook = {
    ...goodContent,
    hookText: 'Are you making these 5 mistakes?',
  }

  const scores = await heuristicEvaluator.evaluate(questionHook, {
    platform: tiktok(),
    brand: testBrand,
  })

  const hookStrength = scores.find(s => s.metric === 'hook-strength')
  expect(hookStrength).toBeDefined()
  // Question + number = high strength
  expect(hookStrength!.score).toBeGreaterThanOrEqual(7)
})

test('heuristic evaluator flags duplicate caption', async () => {
  const duplicateCaption = {
    ...goodContent,
    caption: 'Stop making these 5 mistakes and more details here...',
  }

  const scores = await heuristicEvaluator.evaluate(duplicateCaption, {
    platform: tiktok(),
    brand: testBrand,
  })

  const originality = scores.find(s => s.metric === 'caption-originality')
  expect(originality).toBeDefined()
  expect(originality!.score).toBeLessThan(10)
})
