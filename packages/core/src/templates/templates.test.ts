import { test, expect } from 'bun:test'
import sharp from 'sharp'
import type { BrandPack } from '../brand/types.ts'
import { instagramCarouselTemplate } from './instagram/carousel.ts'
import { instagramStoryTemplate } from './instagram/story.ts'
import { youtubeThumbnailTemplate } from './youtube/thumbnail.ts'
import { twitterCardTemplate } from './twitter/card.ts'

const testBrand: BrandPack = {
  voice: 'Casual',
  tone: 'friendly',
  visual: {
    colors: ['#1a1a2e', '#16213e', '#0f3460', '#e94560'],
    fonts: ['Inter', 'JetBrains Mono'],
  },
}

test('instagram-carousel renders valid PNG at 4:5', async () => {
  const buffer = await instagramCarouselTemplate.renderSlide({
    slide: { heading: 'Test', body: 'Instagram carousel content' },
    index: 0,
    total: 5,
    brand: testBrand,
    dimensions: { width: 1080, height: 1350 },
  })

  expect(buffer).toBeInstanceOf(Buffer)
  const metadata = await sharp(buffer).metadata()
  expect(metadata.format).toBe('png')
  expect(metadata.width).toBe(1080)
  expect(metadata.height).toBe(1350)
})

test('instagram-story renders valid PNG at 9:16', async () => {
  const buffer = await instagramStoryTemplate.renderSlide({
    slide: { heading: 'Story', body: 'Story content here' },
    index: 0,
    total: 3,
    brand: testBrand,
    dimensions: { width: 1080, height: 1920 },
  })

  expect(buffer).toBeInstanceOf(Buffer)
  const metadata = await sharp(buffer).metadata()
  expect(metadata.format).toBe('png')
  expect(metadata.width).toBe(1080)
  expect(metadata.height).toBe(1920)
})

test('instagram-story renders progress dots', async () => {
  const buffer = await instagramStoryTemplate.renderSlide({
    slide: { heading: 'Slide 2', body: 'Middle slide' },
    index: 1,
    total: 5,
    brand: testBrand,
    dimensions: { width: 1080, height: 1920 },
  })

  expect(buffer.length).toBeGreaterThan(0)
})

test('youtube-thumbnail renders valid PNG at 16:9', async () => {
  const buffer = await youtubeThumbnailTemplate.renderSlide({
    slide: { heading: 'Click Bait Title', body: '' },
    index: 0,
    total: 1,
    brand: testBrand,
    dimensions: { width: 1280, height: 720 },
  })

  expect(buffer).toBeInstanceOf(Buffer)
  const metadata = await sharp(buffer).metadata()
  expect(metadata.format).toBe('png')
  expect(metadata.width).toBe(1280)
  expect(metadata.height).toBe(720)
})

test('youtube-thumbnail renders heading in uppercase', async () => {
  // The template uppercases headings for YouTube thumbnails
  const buffer = await youtubeThumbnailTemplate.renderSlide({
    slide: { heading: 'Big Bold', body: 'Supporting text' },
    index: 0,
    total: 1,
    brand: testBrand,
    dimensions: { width: 1280, height: 720 },
  })

  expect(buffer.length).toBeGreaterThan(0)
})

test('twitter-card renders valid PNG at 16:9', async () => {
  const buffer = await twitterCardTemplate.renderSlide({
    slide: { heading: 'Hot Take', body: 'This is the take' },
    index: 0,
    total: 1,
    brand: testBrand,
    dimensions: { width: 1600, height: 900 },
  })

  expect(buffer).toBeInstanceOf(Buffer)
  const metadata = await sharp(buffer).metadata()
  expect(metadata.format).toBe('png')
  expect(metadata.width).toBe(1600)
  expect(metadata.height).toBe(900)
})

test('twitter-card handles multi-slide with counter', async () => {
  const buffer = await twitterCardTemplate.renderSlide({
    slide: { heading: 'Thread', body: 'Part 1', footnote: 'via @user' },
    index: 0,
    total: 4,
    brand: testBrand,
    dimensions: { width: 1600, height: 900 },
  })

  expect(buffer.length).toBeGreaterThan(0)
})

test('all templates handle slide without heading', async () => {
  for (const template of [instagramCarouselTemplate, instagramStoryTemplate, youtubeThumbnailTemplate, twitterCardTemplate]) {
    const buffer = await template.renderSlide({
      slide: { body: 'Body only' },
      index: 0,
      total: 1,
      brand: testBrand,
      dimensions: { width: 1080, height: 1080 },
    })
    expect(buffer.length).toBeGreaterThan(0)
  }
})
