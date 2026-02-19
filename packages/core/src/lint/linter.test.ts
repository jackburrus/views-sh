import { test, expect } from 'bun:test'
import { lint, normalize, lintAndNormalize } from './linter.ts'
import { tiktok } from '../platforms/tiktok.ts'
import type { BrandPack } from '../brand/types.ts'

const testBrand: BrandPack = {
  voice: 'Casual',
  tone: 'friendly',
  taboo: ['hustle', 'grind'],
  formatting: { emojis: false },
  visual: { colors: { primary: '#000', background: '#000', text: '#fff' }, fonts: { heading: 'Inter', body: 'Inter' } },
}

test('lint passes valid content', () => {
  const result = lint(
    {
      caption: 'A short caption',
      hashtags: ['fitness', 'gym'],
      slides: [{ heading: 'Slide 1', body: 'Content' }],
    },
    tiktok(),
    testBrand,
  )

  expect(result.errors).toHaveLength(0)
  expect(result.passed.length).toBeGreaterThan(0)
})

test('lint catches caption over limit', () => {
  const result = lint(
    { caption: 'x'.repeat(5000) },
    tiktok(),
  )

  expect(result.errors.length).toBeGreaterThan(0)
  expect(result.errors.some(e => e.field === 'caption')).toBe(true)
})

test('lint catches too many hashtags', () => {
  const result = lint(
    { hashtags: ['a', 'b', 'c', 'd', 'e', 'f'] },
    tiktok(),
  )

  expect(result.warnings.some(w => w.field === 'hashtags')).toBe(true)
})

test('lint catches too many slides', () => {
  const slides = Array.from({ length: 40 }, (_, i) => ({ body: `Slide ${i}` }))
  const result = lint({ slides }, tiktok())

  expect(result.errors.some(e => e.field === 'slides')).toBe(true)
})

test('lint catches brand taboo words', () => {
  const result = lint(
    { caption: 'Time to hustle and grind!' },
    tiktok(),
    testBrand,
  )

  expect(result.errors.some(e => e.field === 'brand-taboo')).toBe(true)
})

test('lint catches duplicate hashtags', () => {
  const result = lint(
    { hashtags: ['fitness', 'fitness', 'gym'] },
    tiktok(),
  )

  expect(result.warnings.some(w => w.field === 'hashtags' && w.message.includes('Duplicate'))).toBe(true)
})

test('lint catches empty slides', () => {
  const result = lint(
    { slides: [{}, { body: 'Content' }] },
    tiktok(),
  )

  expect(result.warnings.some(w => w.field === 'slides[0]')).toBe(true)
})

test('normalize truncates caption', () => {
  const { content, changes } = normalize(
    { caption: 'x'.repeat(5000) },
    tiktok(),
  )

  expect(content.caption!.length).toBeLessThanOrEqual(4000)
  expect(changes.length).toBeGreaterThan(0)
})

test('normalize caps hashtags', () => {
  const { content, changes } = normalize(
    { hashtags: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] },
    tiktok(),
  )

  expect(content.hashtags!.length).toBeLessThanOrEqual(5)
  expect(changes.length).toBeGreaterThan(0)
})

test('normalize truncates slides', () => {
  const slides = Array.from({ length: 40 }, (_, i) => ({ body: `Slide ${i}` }))
  const { content, changes } = normalize({ slides }, tiktok())

  expect(content.slides!.length).toBeLessThanOrEqual(35)
  expect(changes.length).toBeGreaterThan(0)
})

test('lintAndNormalize auto-fixes then re-lints', () => {
  const { result, content, changes } = lintAndNormalize(
    {
      caption: 'x'.repeat(5000),
      hashtags: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
    },
    tiktok(),
  )

  // After normalize, these should be clean
  expect(content.caption!.length).toBeLessThanOrEqual(4000)
  expect(content.hashtags!.length).toBeLessThanOrEqual(5)
  expect(changes.length).toBeGreaterThan(0)

  // Platform errors should be fixed
  const captionErrors = result.errors.filter(e => e.field === 'caption')
  expect(captionErrors).toHaveLength(0)
})
