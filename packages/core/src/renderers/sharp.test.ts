import { test, expect, afterAll } from 'bun:test'
import { renderTemplate, renderTemplateToFiles } from './sharp.ts'
import { basicTemplate } from '../templates/tiktok/basic.ts'
import sharp from 'sharp'
import { rm } from 'node:fs/promises'
import type { BrandPack } from '../brand/types.ts'

const testBrand: BrandPack = {
  voice: 'Casual',
  tone: 'friendly',
  visual: {
    colors: { primary: '#1a1a2e', secondary: '#16213e', accent: '#e94560', background: '#0f3460', text: '#ffffff' },
    fonts: { heading: 'Inter', body: 'JetBrains Mono' },
  },
}

const TEST_OUTPUT = '/tmp/views-render-test'

afterAll(async () => {
  await rm(TEST_OUTPUT, { recursive: true, force: true }).catch(() => {})
})

test('renderTemplate produces valid PNG buffers', async () => {
  const buffers = await renderTemplate({
    template: basicTemplate,
    brand: testBrand,
    slotValues: [
      { heading: 'Test Heading', body: 'Test body content here' },
    ],
  })

  expect(buffers).toHaveLength(1)
  expect(buffers[0]).toBeInstanceOf(Buffer)
  expect(buffers[0]!.length).toBeGreaterThan(0)

  const metadata = await sharp(buffers[0]!).metadata()
  expect(metadata.format).toBe('png')
  expect(metadata.width).toBe(1080)
  expect(metadata.height).toBe(1920)
})

test('renderTemplate handles multiple slides', async () => {
  const buffers = await renderTemplate({
    template: basicTemplate,
    brand: testBrand,
    slotValues: [
      { heading: 'Slide 1', body: 'First slide content' },
      { heading: 'Slide 2', body: 'Second slide content' },
      { heading: 'Slide 3', body: 'Third slide content' },
    ],
  })

  expect(buffers).toHaveLength(3)
  for (const buf of buffers) {
    const metadata = await sharp(buf).metadata()
    expect(metadata.format).toBe('png')
  }
})

test('renderTemplateToFiles writes PNGs to disk', async () => {
  const paths = await renderTemplateToFiles({
    template: basicTemplate,
    brand: testBrand,
    slotValues: [
      { heading: 'Hook', body: 'Grab attention' },
      { heading: 'Point 1', body: 'First insight' },
    ],
    outputDir: TEST_OUTPUT,
  })

  expect(paths).toHaveLength(2)
  for (const path of paths) {
    const file = Bun.file(path)
    expect(await file.exists()).toBe(true)
  }
})

test('renderTemplate handles slide without heading', async () => {
  const buffers = await renderTemplate({
    template: basicTemplate,
    brand: testBrand,
    slotValues: [
      { body: 'Body only, no heading', heading: '' },
    ],
  })

  expect(buffers[0]!.length).toBeGreaterThan(0)
})
