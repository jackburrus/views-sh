import { test, expect } from 'bun:test'
import sharp from 'sharp'
import type { BrandPack } from '../brand/types.ts'
import { instagramCarouselTemplate } from './instagram/carousel.ts'
import { instagramStoryTemplate } from './instagram/story.ts'
import { youtubeThumbnailTemplate } from './youtube/thumbnail.ts'
import { twitterCardTemplate } from './twitter/card.ts'
import { renderFrame } from '../layout/renderer.ts'

const testBrand: BrandPack = {
  voice: 'Casual',
  tone: 'friendly',
  visual: {
    colors: { primary: '#1a1a2e', secondary: '#16213e', accent: '#e94560', background: '#0f3460', text: '#ffffff' },
    fonts: { heading: 'Inter', body: 'JetBrains Mono' },
  },
}

test('instagram-carousel produces valid Frame', () => {
  const frame = instagramCarouselTemplate.baseFrame({
    slotValues: { heading: 'Test', body: 'Instagram carousel content' },
    index: 0,
    total: 5,
  })
  expect(frame.elements.length).toBeGreaterThan(0)
  expect(frame.background).toBeDefined()
})

test('instagram-carousel renders to PNG', async () => {
  const frame = instagramCarouselTemplate.baseFrame({
    slotValues: { heading: 'Test', body: 'Instagram carousel content' },
    index: 0,
    total: 5,
  })
  const buffer = await renderFrame(frame, {
    brand: testBrand,
    dimensions: instagramCarouselTemplate.dimensions,
  })
  expect(buffer).toBeInstanceOf(Buffer)
  const metadata = await sharp(buffer).metadata()
  expect(metadata.format).toBe('png')
  expect(metadata.width).toBe(1080)
  expect(metadata.height).toBe(1080)
})

test('instagram-story produces valid Frame with progress dots', () => {
  const frame = instagramStoryTemplate.baseFrame({
    slotValues: { heading: 'Story', body: 'Story content here' },
    index: 1,
    total: 5,
  })
  expect(frame.elements.length).toBeGreaterThan(0)
  // Should have circle elements for progress dots
  const circles = frame.elements.filter(e => e.type === 'shape' && e.shape === 'circle')
  expect(circles.length).toBe(5) // one per total slide
})

test('instagram-story renders to PNG', async () => {
  const frame = instagramStoryTemplate.baseFrame({
    slotValues: { heading: 'Story', body: 'Story content here' },
    index: 0,
    total: 3,
  })
  const buffer = await renderFrame(frame, {
    brand: testBrand,
    dimensions: instagramStoryTemplate.dimensions,
  })
  const metadata = await sharp(buffer).metadata()
  expect(metadata.format).toBe('png')
  expect(metadata.width).toBe(1080)
  expect(metadata.height).toBe(1920)
})

test('youtube-thumbnail renders to PNG', async () => {
  const frame = youtubeThumbnailTemplate.baseFrame({
    slotValues: { heading: 'Click Bait Title', body: '' },
    index: 0,
    total: 1,
  })
  const buffer = await renderFrame(frame, {
    brand: testBrand,
    dimensions: youtubeThumbnailTemplate.dimensions,
  })
  const metadata = await sharp(buffer).metadata()
  expect(metadata.format).toBe('png')
  expect(metadata.width).toBe(1920)
  expect(metadata.height).toBe(1080)
})

test('youtube-thumbnail uppercases heading', () => {
  const frame = youtubeThumbnailTemplate.baseFrame({
    slotValues: { heading: 'Big Bold', body: '' },
    index: 0,
    total: 1,
  })
  const textEls = frame.elements.filter(e => e.type === 'text')
  const headingEl = textEls.find(e => e.type === 'text' && (e as any).content?.includes('BIG BOLD'))
  expect(headingEl).toBeDefined()
})

test('twitter-card renders to PNG', async () => {
  const frame = twitterCardTemplate.baseFrame({
    slotValues: { heading: 'Hot Take', body: 'This is the take' },
    index: 0,
    total: 1,
  })
  const buffer = await renderFrame(frame, {
    brand: testBrand,
    dimensions: twitterCardTemplate.dimensions,
  })
  const metadata = await sharp(buffer).metadata()
  expect(metadata.format).toBe('png')
  expect(metadata.width).toBe(1600)
  expect(metadata.height).toBe(900)
})

test('twitter-card hides counter for single slide', () => {
  const frame = twitterCardTemplate.baseFrame({
    slotValues: { heading: 'Thread', body: 'Part 1' },
    index: 0,
    total: 1,
  })
  // With total=1, no counter should appear
  const textEls = frame.elements.filter(e => e.type === 'text')
  const counter = textEls.find(e => e.type === 'text' && (e as any).content?.includes('/'))
  expect(counter).toBeUndefined()
})

test('all templates handle missing heading', () => {
  for (const template of [instagramCarouselTemplate, instagramStoryTemplate, twitterCardTemplate]) {
    const frame = template.baseFrame({
      slotValues: { body: 'Body only', heading: '' },
      index: 0,
      total: 1,
    })
    expect(frame.elements.length).toBeGreaterThan(0)
  }
})
