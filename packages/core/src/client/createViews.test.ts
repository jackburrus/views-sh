import { test, expect } from 'bun:test'
import { createViews } from './createViews.ts'
import { tiktok } from '../platforms/tiktok.ts'
import { mock } from '../providers/mock.ts'
import { slideshowActions } from '../decorators/slideshowActions.ts'
import { captionActions } from '../decorators/captionActions.ts'
import type { BrandPack } from '../brand/types.ts'

const testBrand: BrandPack = {
  voice: 'Casual',
  tone: 'friendly',
  visual: { colors: { primary: '#000', background: '#000', text: '#fff' }, fonts: { heading: 'Inter', body: 'Inter' } },
}

const mockSlideshow = {
  hookText: 'Test hook',
  slides: [
    { heading: 'Slide 1', body: 'Content' },
    { heading: 'Slide 2', body: 'More content' },
  ],
  caption: 'Test caption',
  hashtags: ['test'],
  style: 'educational',
}

const mockCaption = {
  caption: 'Generated caption',
  hashtags: ['test'],
}

test('createViews returns a client with config', () => {
  const agent = createViews({
    platform: tiktok(),
    provider: mock(),
    brand: testBrand,
  })

  expect(agent.platform.id).toBe('tiktok')
  expect(agent.provider.id).toBe('mock')
  expect(agent.brand.voice).toBe('Casual')
})

test('.extend() adds methods to client', () => {
  const agent = createViews({
    platform: tiktok(),
    provider: mock(mockSlideshow),
    brand: testBrand,
  }).extend(slideshowActions)

  expect(agent.generateSlideshow).toBeFunction()
})

test('.extend() chaining works', () => {
  const agent = createViews({
    platform: tiktok(),
    provider: mock(mockSlideshow),
    brand: testBrand,
  })
    .extend(slideshowActions)
    .extend(captionActions)

  expect(agent.generateSlideshow).toBeFunction()
  expect(agent.generateCaption).toBeFunction()
})

test('extended client can generate slideshow', async () => {
  const agent = createViews({
    platform: tiktok(),
    provider: mock(mockSlideshow),
    brand: testBrand,
  }).extend(slideshowActions)

  const result = await agent.generateSlideshow({ topic: 'test topic' })
  expect(result.hookText).toBe('Test hook')
  expect(result.slides).toHaveLength(2)
})

test('extended client can generate caption', async () => {
  const agent = createViews({
    platform: tiktok(),
    provider: mock(mockCaption),
    brand: testBrand,
  }).extend(captionActions)

  const result = await agent.generateCaption({ topic: 'test topic' })
  expect(result.caption).toBe('Generated caption')
})

test('full pipeline: slideshow → caption', async () => {
  // First generate slideshow
  const slideshowAgent = createViews({
    platform: tiktok(),
    provider: mock(mockSlideshow),
    brand: testBrand,
  }).extend(slideshowActions)

  const slides = await slideshowAgent.generateSlideshow({ topic: 'test' })
  expect(slides.slides.length).toBeGreaterThan(0)

  // Then generate caption from slides
  const captionAgent = createViews({
    platform: tiktok(),
    provider: mock(mockCaption),
    brand: testBrand,
  }).extend(captionActions)

  const caption = await captionAgent.generateCaption({
    topic: 'test',
    slides: slides.slides,
    hookText: slides.hookText,
  })
  expect(caption.caption).toBeDefined()
})
