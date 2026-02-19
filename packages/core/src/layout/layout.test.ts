import { test, expect, afterAll } from 'bun:test'
import sharp from 'sharp'
import { frameSchema, contentSpecSchema, textElementSchema, shapeElementSchema } from './schemas.ts'
import { renderFrame, renderFrames } from './renderer.ts'
import { resolveFrame } from './resolver.ts'
import { buildFrameSvg, escapeXml, wrapText } from './svg.ts'
import { registerElementType, getElementType, listElementTypes } from './elementRegistry.ts'
import type { Frame } from './types.ts'
import type { BrandPack } from '../brand/types.ts'
import { rm } from 'node:fs/promises'

const testBrand: BrandPack = {
  voice: 'Casual',
  tone: 'friendly',
  visual: {
    colors: { primary: '#1a1a2e', secondary: '#16213e', accent: '#e94560', background: '#0f3460', text: '#ffffff' },
    fonts: { heading: 'Inter', body: 'JetBrains Mono' },
  },
}

const TEST_OUTPUT = '/tmp/views-layout-test'

afterAll(async () => {
  await rm(TEST_OUTPUT, { recursive: true, force: true }).catch(() => {})
})

// --- Schema tests ---

test('textElementSchema validates correctly', () => {
  expect(() => textElementSchema.parse({
    type: 'text',
    content: 'Hello world',
    style: { size: 32, color: '#fff' },
    layout: { x: 10, y: 20 },
  })).not.toThrow()
})

test('shapeElementSchema validates correctly', () => {
  expect(() => shapeElementSchema.parse({
    type: 'shape',
    shape: 'rect',
    fill: '#ff0000',
    layout: { x: 0, y: 0, width: 100, height: 50 },
  })).not.toThrow()
})

test('frameSchema validates a complete frame', () => {
  expect(() => frameSchema.parse({
    elements: [
      { type: 'text', content: 'Heading', style: { size: 64 } },
      { type: 'shape', shape: 'rect', fill: '#ff0000', layout: { x: 0, y: 0, width: 100, height: 4 } },
    ],
    background: { color: '#000000' },
  })).not.toThrow()
})

test('contentSpecSchema validates a content spec', () => {
  expect(() => contentSpecSchema.parse({
    type: 'carousel',
    platform: 'tiktok',
    frames: [{
      elements: [{ type: 'text', content: 'Hello' }],
      background: { color: '#000' },
    }],
    caption: 'A caption',
    hashtags: ['test'],
  })).not.toThrow()
})

test('frameSchema rejects invalid shape type', () => {
  expect(() => frameSchema.parse({
    elements: [{ type: 'shape', shape: 'pentagon' }],
  })).toThrow()
})

// --- SVG builder tests ---

test('escapeXml escapes special characters', () => {
  expect(escapeXml('<script>"hello"&\'world\'')).toBe('&lt;script&gt;&quot;hello&quot;&amp;&apos;world&apos;')
})

test('wrapText wraps long text into lines', () => {
  const lines = wrapText('This is a long sentence that should be wrapped', 20)
  expect(lines.length).toBeGreaterThan(1)
  for (const line of lines) {
    expect(line.length).toBeLessThanOrEqual(25) // some slack for word boundaries
  }
})

test('buildFrameSvg produces valid SVG', () => {
  const svg = buildFrameSvg(
    [{ type: 'text', content: 'Hello', style: { size: 32 } }],
    1080,
    1920,
    { color: '#000000' },
  )
  expect(svg).toContain('<svg')
  expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"')
  expect(svg).toContain('Hello')
})

// --- Resolver tests ---

test('resolveFrame resolves brand tokens', () => {
  const frame: Frame = {
    elements: [
      {
        type: 'text',
        content: 'Hello',
        style: { color: '@text', family: '@heading', size: 64 },
        layout: { x: 80, y: 200, width: 920 },
      },
      {
        type: 'shape',
        shape: 'rect',
        fill: '@primary',
        layout: { x: 0, y: 0, width: 1080, height: 4 },
      },
    ],
    background: { color: '@background' },
  }

  const resolved = resolveFrame(frame, testBrand, { width: 1080, height: 1920 })

  // Check text element
  const textEl = resolved.elements[0]!
  expect(textEl.type).toBe('text')
  if (textEl.type === 'text') {
    expect(textEl.style?.color).toBe('#ffffff')
    expect(textEl.style?.family).toBe('Inter')
  }

  // Check shape element
  const shapeEl = resolved.elements[1]!
  if (shapeEl.type === 'shape') {
    expect(shapeEl.fill).toBe('#1a1a2e')
  }

  // Check background
  expect(resolved.background?.color).toBe('#0f3460')
})

test('resolveFrame passes through non-token values', () => {
  const frame: Frame = {
    elements: [{
      type: 'text',
      content: 'Test',
      style: { color: '#ff0000', family: 'Arial', size: 32 },
    }],
    background: { color: '#123456' },
  }

  const resolved = resolveFrame(frame, testBrand, { width: 1080, height: 1920 })
  const textEl = resolved.elements[0]!
  if (textEl.type === 'text') {
    expect(textEl.style?.color).toBe('#ff0000')
    expect(textEl.style?.family).toBe('Arial')
  }
  expect(resolved.background?.color).toBe('#123456')
})

// --- Renderer tests ---

test('renderFrame produces a valid PNG buffer', async () => {
  const frame: Frame = {
    elements: [
      {
        type: 'text',
        content: 'Hello World',
        style: { family: 'sans-serif', size: 64, weight: 'bold', color: '#ffffff', align: 'center' },
        layout: { x: 80, y: 200, width: 920 },
      },
      {
        type: 'shape',
        shape: 'rect',
        fill: '#e94560',
        layout: { x: 0, y: 0, width: 1080, height: 4 },
      },
    ],
    background: { color: '#1a1a2e' },
  }

  const buffer = await renderFrame(frame, {
    brand: testBrand,
    dimensions: { width: 1080, height: 1920 },
  })

  expect(buffer).toBeInstanceOf(Buffer)
  expect(buffer.length).toBeGreaterThan(0)

  const metadata = await sharp(buffer).metadata()
  expect(metadata.format).toBe('png')
  expect(metadata.width).toBe(1080)
  expect(metadata.height).toBe(1920)
})

test('renderFrame with gradient background', async () => {
  const frame: Frame = {
    elements: [
      { type: 'text', content: 'Gradient Test', style: { size: 48, color: '#fff' } },
    ],
    background: {
      gradient: {
        type: 'linear',
        angle: 135,
        stops: [
          { offset: 0, color: '#1a1a2e' },
          { offset: 1, color: '#e94560', opacity: 0.8 },
        ],
      },
    },
  }

  const buffer = await renderFrame(frame, {
    brand: testBrand,
    dimensions: { width: 1080, height: 1920 },
  })

  const metadata = await sharp(buffer).metadata()
  expect(metadata.format).toBe('png')
})

test('renderFrames writes multiple PNGs to disk', async () => {
  const frames: Frame[] = [
    {
      elements: [{ type: 'text', content: 'Frame 1' }],
      background: { color: '#000' },
    },
    {
      elements: [{ type: 'text', content: 'Frame 2' }],
      background: { color: '#111' },
    },
  ]

  const paths = await renderFrames(frames, {
    brand: testBrand,
    dimensions: { width: 1080, height: 1920 },
    outputDir: TEST_OUTPUT,
  })

  expect(paths).toHaveLength(2)
  expect(paths[0]).toContain('frame-01.png')
  expect(paths[1]).toContain('frame-02.png')

  for (const path of paths) {
    const file = Bun.file(path)
    expect(await file.exists()).toBe(true)
  }
})

// --- Element registry tests ---

test('registerElementType and getElementType', () => {
  registerElementType({
    type: 'badge',
    schema: {} as any,
    renderSvg: (el, w, h) => '<rect width="100" height="30" fill="red"/>',
  })

  const et = getElementType('badge')
  expect(et).toBeDefined()
  expect(et!.type).toBe('badge')
})

test('listElementTypes includes registered types', () => {
  const types = listElementTypes()
  expect(types).toContain('badge')
})
