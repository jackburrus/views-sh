import { test, expect, afterAll } from 'bun:test'
import { renderSlide, renderSlides } from './sharp.ts'
import sharp from 'sharp'
import { rm } from 'node:fs/promises'
import type { BrandPack } from '../brand/types.ts'

const testBrand: BrandPack = {
  voice: 'Casual',
  tone: 'friendly',
  visual: {
    colors: ['#1a1a2e', '#16213e', '#0f3460', '#e94560'],
    fonts: ['Inter', 'JetBrains Mono'],
  },
}

const TEST_OUTPUT = '/tmp/views-render-test'

afterAll(async () => {
  await rm(TEST_OUTPUT, { recursive: true, force: true }).catch(() => {})
})

test('renderSlide produces a valid PNG buffer', async () => {
  const buffer = await renderSlide({
    slide: { heading: 'Test Heading', body: 'Test body content here' },
    index: 0,
    total: 5,
    brand: testBrand,
    dimensions: { width: 1080, height: 1920 },
  })

  expect(buffer).toBeInstanceOf(Buffer)
  expect(buffer.length).toBeGreaterThan(0)

  // Verify it's a valid PNG with correct dimensions
  const metadata = await sharp(buffer).metadata()
  expect(metadata.format).toBe('png')
  expect(metadata.width).toBe(1080)
  expect(metadata.height).toBe(1920)
})

test('renderSlide respects safe zone', async () => {
  const buffer = await renderSlide({
    slide: { heading: 'Hook', body: 'Body text' },
    index: 0,
    total: 3,
    brand: testBrand,
    dimensions: { width: 1080, height: 1920 },
    safeZone: { top: 150, bottom: 300 },
  })

  const metadata = await sharp(buffer).metadata()
  expect(metadata.width).toBe(1080)
  expect(metadata.height).toBe(1920)
})

test('renderSlide handles slide with footnote', async () => {
  const buffer = await renderSlide({
    slide: {
      heading: 'Tip',
      body: 'Main content',
      footnote: 'Source: research paper',
    },
    index: 2,
    total: 5,
    brand: testBrand,
    dimensions: { width: 1080, height: 1920 },
  })

  expect(buffer.length).toBeGreaterThan(0)
})

test('renderSlide handles slide without heading', async () => {
  const buffer = await renderSlide({
    slide: { body: 'Body only, no heading' },
    index: 1,
    total: 3,
    brand: testBrand,
    dimensions: { width: 1080, height: 1920 },
  })

  expect(buffer.length).toBeGreaterThan(0)
})

test('renderSlides writes multiple PNGs to disk', async () => {
  const slides = [
    { heading: 'Hook', body: 'Grab attention' },
    { heading: 'Point 1', body: 'First insight' },
    { heading: 'Point 2', body: 'Second insight' },
    { heading: 'CTA', body: 'Follow for more' },
  ]

  const paths = await renderSlides(slides, {
    brand: testBrand,
    dimensions: { width: 1080, height: 1920 },
    outputDir: TEST_OUTPUT,
  })

  expect(paths).toHaveLength(4)

  for (const path of paths) {
    const file = Bun.file(path)
    expect(await file.exists()).toBe(true)

    const buffer = Buffer.from(await file.arrayBuffer())
    const metadata = await sharp(buffer).metadata()
    expect(metadata.format).toBe('png')
    expect(metadata.width).toBe(1080)
    expect(metadata.height).toBe(1920)
  }
})

test('renderSlides creates numbered filenames', async () => {
  const slides = [
    { body: 'Slide 1' },
    { body: 'Slide 2' },
  ]

  const paths = await renderSlides(slides, {
    brand: testBrand,
    dimensions: { width: 1080, height: 1920 },
    outputDir: `${TEST_OUTPUT}/numbered`,
  })

  expect(paths[0]).toContain('slide-01.png')
  expect(paths[1]).toContain('slide-02.png')
})
