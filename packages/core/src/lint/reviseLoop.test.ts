import { test, expect } from 'bun:test'
import { reviseLoop } from './reviseLoop.ts'
import { tiktok } from '../platforms/tiktok.ts'
import { mock } from '../providers/mock.ts'
import type { BrandPack } from '../brand/types.ts'
import type { PlatformContent } from '../platforms/types.ts'

const testBrand: BrandPack = {
  voice: 'Casual',
  tone: 'friendly',
  taboo: ['hustle'],
  visual: { colors: { primary: '#000', background: '#000', text: '#fff' }, fonts: { heading: 'Inter', body: 'Inter' } },
}

test('reviseLoop passes clean content through', async () => {
  const result = await reviseLoop(
    async () => ({
      caption: 'A short caption',
      hashtags: ['fitness', 'gym'],
    }),
    {
      platform: tiktok(),
      provider: mock(),
      brand: testBrand,
    },
  )

  expect(result.revised).toBe(false)
  expect(result.revisionCount).toBe(0)
  expect(result.lintResult.errors).toHaveLength(0)
})

test('reviseLoop normalizes fixable issues', async () => {
  const result = await reviseLoop(
    async () => ({
      caption: 'x'.repeat(5000),
      hashtags: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
    }),
    {
      platform: tiktok(),
      provider: mock(),
      brand: testBrand,
    },
  )

  // Normalization should fix these
  expect(result.data.caption!.length).toBeLessThanOrEqual(4000)
  expect(result.data.hashtags!.length).toBeLessThanOrEqual(5)
  expect(result.changes.length).toBeGreaterThan(0)
})

test('reviseLoop calls revise function for unfixable errors', async () => {
  let reviseCallCount = 0

  const result = await reviseLoop<PlatformContent>(
    async () => ({
      caption: 'Time to hustle!', // brand taboo
    }),
    {
      platform: tiktok(),
      provider: mock(),
      brand: testBrand,
      revise: async (content, errors) => {
        reviseCallCount++
        // Fix the taboo violation
        return {
          ...content,
          caption: content.caption?.replace(/hustle/gi, 'work hard') ?? '',
        }
      },
    },
  )

  expect(reviseCallCount).toBeGreaterThan(0)
  expect(result.revised).toBe(true)
  // After revision, taboo should be gone
  expect(result.data.caption).not.toContain('hustle')
})

test('reviseLoop caps at max retries', async () => {
  let reviseCallCount = 0

  const result = await reviseLoop<PlatformContent>(
    async () => ({
      caption: 'Time to hustle!',
    }),
    {
      platform: tiktok(),
      provider: mock(),
      brand: testBrand,
      revise: async (content, _errors) => {
        reviseCallCount++
        // Never fix it
        return content
      },
    },
  )

  // Should stop after max retries (2)
  expect(reviseCallCount).toBeLessThanOrEqual(2)
  expect(result.lintResult.errors.length).toBeGreaterThan(0)
})
