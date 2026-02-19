import { test, expect } from 'bun:test'
import { generateSlideshow, slideshowSchema } from './generateSlideshow.ts'
import { tiktok } from '../../platforms/tiktok.ts'
import { mock } from '../../providers/mock.ts'
import type { BrandPack } from '../../brand/types.ts'

const testBrand: BrandPack = {
  voice: 'Casual and direct',
  tone: 'confident',
  taboo: ['hustle', 'grind'],
  formatting: { emojis: false },
  visual: { colors: { primary: '#000', background: '#000', text: '#fff' }, fonts: { heading: 'Inter', body: 'Inter' } },
}

const mockSlideshow = {
  hookText: 'Stop making these mistakes',
  slides: [
    { heading: 'The Hook', body: 'Most people get this wrong' },
    { heading: 'Mistake 1', body: 'Not warming up properly' },
    { heading: 'Mistake 2', body: 'Going too heavy too fast' },
    { heading: 'The Fix', body: 'Start light, build form first' },
    { heading: 'Follow for more', body: 'Save this for your next workout' },
  ],
  caption: 'Five kettlebell mistakes I see every day at the gym.',
  hashtags: ['kettlebell', 'fitness', 'workout'],
  style: 'educational',
}

test('generateSlideshow returns valid schema', async () => {
  const result = await generateSlideshow(
    {
      platform: tiktok(),
      provider: mock(mockSlideshow),
      brand: testBrand,
    },
    { topic: '5 kettlebell mistakes' },
  )

  expect(result.hookText).toBe('Stop making these mistakes')
  expect(result.slides).toHaveLength(5)
  expect(result.slides[0]!.heading).toBe('The Hook')
  expect(result.hashtags).toHaveLength(3)

  // Validate against schema
  const parsed = slideshowSchema.parse(result)
  expect(parsed).toBeDefined()
})

test('generateSlideshow normalizes with platform hooks', async () => {
  const tooManyHashtags = {
    ...mockSlideshow,
    hashtags: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], // 8 tags, TikTok max is 5
  }

  const result = await generateSlideshow(
    {
      platform: tiktok(),
      provider: mock(tooManyHashtags),
      brand: testBrand,
    },
    { topic: 'test' },
  )

  // TikTok normalize caps hashtags at 5
  expect(result.hashtags!.length).toBeLessThanOrEqual(5)
})

test('slideshowSchema validates correctly', () => {
  expect(() => slideshowSchema.parse(mockSlideshow)).not.toThrow()

  // Missing required field
  expect(() => slideshowSchema.parse({ slides: [] })).toThrow()
  expect(() => slideshowSchema.parse({ hookText: 'test' })).toThrow()
})
