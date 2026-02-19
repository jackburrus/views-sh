import { test, expect } from 'bun:test'
import { generateCaption, captionSchema } from './generateCaption.ts'
import { tiktok } from '../../platforms/tiktok.ts'
import { mock } from '../../providers/mock.ts'
import type { BrandPack } from '../../brand/types.ts'

const testBrand: BrandPack = {
  voice: 'Casual and direct',
  tone: 'confident',
  formatting: { emojis: false },
  visual: { colors: { primary: '#000', background: '#000', text: '#fff' }, fonts: { heading: 'Inter', body: 'Inter' } },
}

const mockCaption = {
  caption: 'I see these mistakes every single day at the gym. The worst part? Most people have no idea.',
  hashtags: ['kettlebell', 'fitness', 'gym'],
}

test('generateCaption returns valid schema', async () => {
  const result = await generateCaption(
    {
      platform: tiktok(),
      provider: mock(mockCaption),
      brand: testBrand,
    },
    { topic: '5 kettlebell mistakes' },
  )

  expect(result.caption).toContain('mistakes')
  expect(result.hashtags).toHaveLength(3)

  const parsed = captionSchema.parse(result)
  expect(parsed).toBeDefined()
})

test('generateCaption accepts slides input', async () => {
  const result = await generateCaption(
    {
      platform: tiktok(),
      provider: mock(mockCaption),
      brand: testBrand,
    },
    {
      topic: 'kettlebell tips',
      slides: [
        { heading: 'Hook', body: 'Stop doing this' },
        { heading: 'Tip 1', body: 'Warm up first' },
      ],
      hookText: 'Stop doing this',
    },
  )

  expect(result.caption).toBeDefined()
  expect(result.hashtags).toBeDefined()
})

test('generateCaption normalizes hashtags', async () => {
  const tooManyTags = {
    caption: 'Test caption',
    hashtags: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
  }

  const result = await generateCaption(
    {
      platform: tiktok(),
      provider: mock(tooManyTags),
      brand: testBrand,
    },
    { topic: 'test' },
  )

  expect(result.hashtags.length).toBeLessThanOrEqual(5)
})
