import { test, expect, afterAll } from 'bun:test'
import sharp from 'sharp'
import { frameSchema, contentSpecSchema, textElementSchema, shapeElementSchema, imageElementSchema } from './schemas.ts'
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

// ====================================================================
// Phase 1: Effects System Tests
// ====================================================================

test('schema validates element with effects', () => {
  expect(() => textElementSchema.parse({
    type: 'text',
    content: 'Shadow text',
    effects: {
      dropShadow: { offsetX: 2, offsetY: 4, blur: 6, color: '#000000' },
      blendMode: 'multiply',
      transform: { rotate: 15, scale: 1.2 },
    },
  })).not.toThrow()
})

test('schema validates effects with spread', () => {
  expect(() => shapeElementSchema.parse({
    type: 'shape',
    shape: 'rect',
    fill: '#ff0000',
    effects: {
      dropShadow: { offsetX: 0, offsetY: 4, blur: 8, color: '#000', spread: 2 },
      blur: 3,
    },
  })).not.toThrow()
})

test('SVG contains filter elements for drop shadow', () => {
  const svg = buildFrameSvg(
    [{
      type: 'shape',
      shape: 'rect',
      fill: '#ff0000',
      layout: { x: 10, y: 10, width: 100, height: 100 },
      effects: { dropShadow: { offsetX: 2, offsetY: 4, blur: 6, color: '#000000' } },
    }],
    500, 500,
    { color: '#ffffff' },
  )
  expect(svg).toContain('<filter')
  expect(svg).toContain('feGaussianBlur')
  expect(svg).toContain('feOffset')
})

test('SVG contains transform attribute for effects', () => {
  const svg = buildFrameSvg(
    [{
      type: 'text',
      content: 'Rotated',
      effects: { transform: { rotate: 45, scale: 1.5 } },
    }],
    500, 500,
    { color: '#000' },
  )
  expect(svg).toContain('transform=')
  expect(svg).toContain('rotate(45)')
  expect(svg).toContain('scale(1.5)')
})

test('SVG contains mix-blend-mode style', () => {
  const svg = buildFrameSvg(
    [{
      type: 'shape',
      shape: 'circle',
      fill: '#ff0000',
      layout: { x: 0, y: 0, width: 100, height: 100 },
      effects: { blendMode: 'multiply' },
    }],
    500, 500,
    { color: '#000' },
  )
  expect(svg).toContain('mix-blend-mode:multiply')
})

test('resolver resolves dropShadow color token', () => {
  const frame: Frame = {
    elements: [{
      type: 'text',
      content: 'Test',
      effects: { dropShadow: { offsetX: 2, offsetY: 2, blur: 4, color: '@primary' } },
    }],
    background: { color: '#000' },
  }
  const resolved = resolveFrame(frame, testBrand, { width: 500, height: 500 })
  const el = resolved.elements[0]!
  if (el.type === 'text') {
    expect(el.effects?.dropShadow?.color).toBe('#1a1a2e')
  }
})

test('renderFrame with effects produces valid PNG', async () => {
  const frame: Frame = {
    elements: [{
      type: 'text',
      content: 'Effects Test',
      style: { size: 48, color: '#fff' },
      effects: {
        dropShadow: { offsetX: 3, offsetY: 3, blur: 5, color: '#000000' },
        transform: { rotate: 5 },
      },
    }],
    background: { color: '#1a1a2e' },
  }
  const buffer = await renderFrame(frame, { brand: testBrand, dimensions: { width: 500, height: 500 } })
  const metadata = await sharp(buffer).metadata()
  expect(metadata.format).toBe('png')
  expect(metadata.width).toBe(500)
})

// ====================================================================
// Phase 2: Enhanced Text Rendering Tests
// ====================================================================

test('schema validates enhanced text styles', () => {
  expect(() => textElementSchema.parse({
    type: 'text',
    content: 'Styled text',
    style: {
      fontStyle: 'italic',
      letterSpacing: 2,
      textDecoration: 'underline',
      textTransform: 'uppercase',
      textShadow: { offsetX: 1, offsetY: 1, blur: 2, color: '#000' },
      textStroke: { width: 1, color: '#fff' },
    },
  })).not.toThrow()
})

test('SVG contains font-style attribute', () => {
  const svg = buildFrameSvg(
    [{ type: 'text', content: 'Italic', style: { fontStyle: 'italic' } }],
    500, 500,
    { color: '#000' },
  )
  expect(svg).toContain('font-style="italic"')
})

test('SVG contains letter-spacing attribute', () => {
  const svg = buildFrameSvg(
    [{ type: 'text', content: 'Spaced', style: { letterSpacing: 3 } }],
    500, 500,
    { color: '#000' },
  )
  expect(svg).toContain('letter-spacing="3"')
})

test('SVG contains text-decoration attribute', () => {
  const svg = buildFrameSvg(
    [{ type: 'text', content: 'Underlined', style: { textDecoration: 'underline' } }],
    500, 500,
    { color: '#000' },
  )
  expect(svg).toContain('text-decoration="underline"')
})

test('SVG applies textTransform uppercase', () => {
  const svg = buildFrameSvg(
    [{ type: 'text', content: 'hello world', style: { textTransform: 'uppercase' } }],
    500, 500,
    { color: '#000' },
  )
  expect(svg).toContain('HELLO WORLD')
})

test('SVG contains paint-order="stroke" for textStroke', () => {
  const svg = buildFrameSvg(
    [{ type: 'text', content: 'Stroke', style: { textStroke: { width: 2, color: '#000' } } }],
    500, 500,
    { color: '#fff' },
  )
  expect(svg).toContain('paint-order="stroke"')
  expect(svg).toContain('stroke="#000"')
  expect(svg).toContain('stroke-width="2"')
})

test('SVG contains feDropShadow for textShadow', () => {
  const svg = buildFrameSvg(
    [{ type: 'text', content: 'Shadow', style: { textShadow: { offsetX: 2, offsetY: 2, blur: 3, color: '#000' } } }],
    500, 500,
    { color: '#fff' },
  )
  expect(svg).toContain('feDropShadow')
})

test('resolver resolves textShadow and textStroke color tokens', () => {
  const frame: Frame = {
    elements: [{
      type: 'text',
      content: 'Test',
      style: {
        textShadow: { offsetX: 1, offsetY: 1, blur: 2, color: '@primary' },
        textStroke: { width: 1, color: '@accent' },
      },
    }],
    background: { color: '#000' },
  }
  const resolved = resolveFrame(frame, testBrand, { width: 500, height: 500 })
  const el = resolved.elements[0]!
  if (el.type === 'text') {
    expect(el.style?.textShadow?.color).toBe('#1a1a2e')
    expect(el.style?.textStroke?.color).toBe('#e94560')
  }
})

// ====================================================================
// Phase 3: Enhanced Image Processing Tests
// ====================================================================

test('schema validates image with filters', () => {
  expect(() => imageElementSchema.parse({
    type: 'image',
    src: 'test.png',
    filters: { grayscale: true, brightness: 1.2, contrast: 0.9, blur: 2 },
    crop: { focus: 'attention' },
    tint: '#ff0000',
    blendMode: 'multiply',
  })).not.toThrow()
})

test('schema validates image with sepia filter', () => {
  expect(() => imageElementSchema.parse({
    type: 'image',
    src: 'test.png',
    filters: { sepia: true, saturation: 0.8, hue: 45 },
  })).not.toThrow()
})

test('frameSchema validates frame with image filters', () => {
  expect(() => frameSchema.parse({
    elements: [{
      type: 'image',
      src: 'test.png',
      filters: { grayscale: true },
      layout: { x: 0, y: 0, width: 200, height: 200 },
    }],
    background: { color: '#000' },
  })).not.toThrow()
})

test('resolver resolves tint token on image', () => {
  const frame: Frame = {
    elements: [{
      type: 'image',
      src: 'test.png',
      tint: '@accent',
    }],
    background: { color: '#000' },
  }
  const resolved = resolveFrame(frame, testBrand, { width: 500, height: 500 })
  const el = resolved.elements[0]!
  if (el.type === 'image') {
    expect(el.tint).toBe('#e94560')
  }
})

// ====================================================================
// Phase 4: Advanced Shapes Tests
// ====================================================================

test('schema validates ellipse shape', () => {
  expect(() => shapeElementSchema.parse({
    type: 'shape',
    shape: 'ellipse',
    fill: '#ff0000',
    layout: { x: 0, y: 0, width: 200, height: 100 },
  })).not.toThrow()
})

test('schema validates polygon shape', () => {
  expect(() => shapeElementSchema.parse({
    type: 'shape',
    shape: 'polygon',
    fill: '#00ff00',
    points: 6,
    layout: { x: 0, y: 0, width: 100, height: 100 },
  })).not.toThrow()
})

test('schema validates star polygon (with innerRadius)', () => {
  expect(() => shapeElementSchema.parse({
    type: 'shape',
    shape: 'polygon',
    fill: '#ffff00',
    points: 5,
    innerRadius: 0.4,
    layout: { x: 0, y: 0, width: 100, height: 100 },
  })).not.toThrow()
})

test('schema validates path shape', () => {
  expect(() => shapeElementSchema.parse({
    type: 'shape',
    shape: 'path',
    fill: '#0000ff',
    path: 'M10 80 C 40 10, 65 10, 95 80 S 150 150, 180 80',
  })).not.toThrow()
})

test('schema validates shape with gradient fill', () => {
  expect(() => shapeElementSchema.parse({
    type: 'shape',
    shape: 'rect',
    fill: {
      type: 'linear',
      angle: 90,
      stops: [
        { offset: 0, color: '#ff0000' },
        { offset: 1, color: '#0000ff' },
      ],
    },
    layout: { x: 0, y: 0, width: 200, height: 200 },
  })).not.toThrow()
})

test('SVG contains <ellipse> for ellipse shape', () => {
  const svg = buildFrameSvg(
    [{
      type: 'shape',
      shape: 'ellipse',
      fill: '#ff0000',
      layout: { x: 50, y: 50, width: 200, height: 100 },
    }],
    500, 500,
    { color: '#000' },
  )
  expect(svg).toContain('<ellipse')
  expect(svg).toContain('rx="100"')
  expect(svg).toContain('ry="50"')
})

test('SVG contains <polygon points= for polygon shape', () => {
  const svg = buildFrameSvg(
    [{
      type: 'shape',
      shape: 'polygon',
      fill: '#00ff00',
      points: 3,
      layout: { x: 0, y: 0, width: 100, height: 100 },
    }],
    500, 500,
    { color: '#000' },
  )
  expect(svg).toContain('<polygon points=')
})

test('SVG contains <path d= for path shape', () => {
  const svg = buildFrameSvg(
    [{
      type: 'shape',
      shape: 'path',
      fill: '#0000ff',
      path: 'M10 10 L 90 90',
      layout: { x: 10, y: 10, width: 100, height: 100 },
    }],
    500, 500,
    { color: '#000' },
  )
  expect(svg).toContain('<path d=')
  expect(svg).toContain('M10 10 L 90 90')
})

test('SVG contains linearGradient for gradient fill on shape', () => {
  const svg = buildFrameSvg(
    [{
      type: 'shape',
      shape: 'rect',
      fill: {
        type: 'linear',
        angle: 90,
        stops: [
          { offset: 0, color: '#ff0000' },
          { offset: 1, color: '#0000ff' },
        ],
      },
      layout: { x: 0, y: 0, width: 200, height: 200 },
    }],
    500, 500,
    { color: '#000' },
  )
  expect(svg).toContain('<linearGradient')
  expect(svg).toContain('url(#')
})

test('resolver resolves gradient fill stop colors', () => {
  const frame: Frame = {
    elements: [{
      type: 'shape',
      shape: 'rect',
      fill: {
        type: 'linear',
        stops: [
          { offset: 0, color: '@primary' },
          { offset: 1, color: '@accent' },
        ],
      },
      layout: { x: 0, y: 0, width: 200, height: 200 },
    }],
    background: { color: '#000' },
  }
  const resolved = resolveFrame(frame, testBrand, { width: 500, height: 500 })
  const el = resolved.elements[0]!
  if (el.type === 'shape' && typeof el.fill === 'object' && el.fill !== null) {
    expect(el.fill.stops[0]!.color).toBe('#1a1a2e')
    expect(el.fill.stops[1]!.color).toBe('#e94560')
  }
})

test('renderFrame with ellipse and polygon produces valid PNG', async () => {
  const frame: Frame = {
    elements: [
      {
        type: 'shape',
        shape: 'ellipse',
        fill: '#e94560',
        layout: { x: 50, y: 50, width: 200, height: 100 },
      },
      {
        type: 'shape',
        shape: 'polygon',
        fill: '#16213e',
        points: 6,
        layout: { x: 100, y: 200, width: 150, height: 150 },
      },
    ],
    background: { color: '#1a1a2e' },
  }
  const buffer = await renderFrame(frame, { brand: testBrand, dimensions: { width: 500, height: 500 } })
  const metadata = await sharp(buffer).metadata()
  expect(metadata.format).toBe('png')
})

// ====================================================================
// Phase 5: Background Enhancements Tests
// ====================================================================

test('schema validates background with overlay', () => {
  expect(() => frameSchema.parse({
    elements: [{ type: 'text', content: 'Test' }],
    background: {
      color: '#000',
      overlay: { color: '#ff0000', opacity: 0.5 },
    },
  })).not.toThrow()
})

test('schema validates background image with blur and filters', () => {
  expect(() => frameSchema.parse({
    elements: [{ type: 'text', content: 'Test' }],
    background: {
      image: {
        src: 'bg.jpg',
        fit: 'cover',
        blur: 10,
        filters: { grayscale: true, brightness: 0.8 },
      },
    },
  })).not.toThrow()
})

test('resolver resolves overlay color token', () => {
  const frame: Frame = {
    elements: [{ type: 'text', content: 'Test' }],
    background: {
      color: '#000',
      overlay: { color: '@accent', opacity: 0.5 },
    },
  }
  const resolved = resolveFrame(frame, testBrand, { width: 500, height: 500 })
  expect(resolved.background?.overlay?.color).toBe('#e94560')
})

// ====================================================================
// Phase 6: Post-Processing Tests
// ====================================================================

test('schema validates frame with postProcess', () => {
  expect(() => frameSchema.parse({
    elements: [{ type: 'text', content: 'Test' }],
    background: { color: '#000' },
    postProcess: {
      vignette: { intensity: 0.5, radius: 0.6 },
      colorGrade: { brightness: 1.1, saturation: 0.9, gamma: 1.2 },
      grain: { intensity: 0.3 },
    },
  })).not.toThrow()
})

test('renderFrame with vignette post-processing', async () => {
  const baseFrame: Frame = {
    elements: [{ type: 'shape', shape: 'rect', fill: '#ff0000', layout: { x: 0, y: 0, width: 300, height: 300 } }],
    background: { color: '#ffffff' },
  }
  const vignetteFrame: Frame = {
    ...baseFrame,
    postProcess: { vignette: { intensity: 0.8, radius: 0.3 } },
  }

  const baseBuffer = await renderFrame(baseFrame, { brand: testBrand, dimensions: { width: 300, height: 300 } })
  const vignetteBuffer = await renderFrame(vignetteFrame, { brand: testBrand, dimensions: { width: 300, height: 300 } })

  // Vignetted frame should be different from non-vignetted
  expect(Buffer.compare(baseBuffer, vignetteBuffer)).not.toBe(0)

  const metadata = await sharp(vignetteBuffer).metadata()
  expect(metadata.format).toBe('png')
})

test('renderFrame with color grading', async () => {
  const baseFrame: Frame = {
    elements: [{ type: 'shape', shape: 'rect', fill: '#ff0000', layout: { x: 0, y: 0, width: 300, height: 300 } }],
    background: { color: '#888888' },
  }
  const gradedFrame: Frame = {
    ...baseFrame,
    postProcess: { colorGrade: { brightness: 1.5, saturation: 0.5 } },
  }

  const baseBuffer = await renderFrame(baseFrame, { brand: testBrand, dimensions: { width: 300, height: 300 } })
  const gradedBuffer = await renderFrame(gradedFrame, { brand: testBrand, dimensions: { width: 300, height: 300 } })

  expect(Buffer.compare(baseBuffer, gradedBuffer)).not.toBe(0)
})

test('renderFrame with grain post-processing', async () => {
  const baseFrame: Frame = {
    elements: [{ type: 'text', content: 'Grain', style: { size: 48, color: '#fff' } }],
    background: { color: '#1a1a2e' },
  }
  const grainFrame: Frame = {
    ...baseFrame,
    postProcess: { grain: { intensity: 0.5 } },
  }

  const baseBuffer = await renderFrame(baseFrame, { brand: testBrand, dimensions: { width: 300, height: 300 } })
  const grainBuffer = await renderFrame(grainFrame, { brand: testBrand, dimensions: { width: 300, height: 300 } })

  expect(Buffer.compare(baseBuffer, grainBuffer)).not.toBe(0)
  const metadata = await sharp(grainBuffer).metadata()
  expect(metadata.format).toBe('png')
})

// ====================================================================
// All new properties are optional — existing frames must still work
// ====================================================================

test('existing frame without new properties still renders', async () => {
  const frame: Frame = {
    elements: [
      { type: 'text', content: 'Legacy frame' },
      { type: 'shape', shape: 'rect', fill: '#ff0000', layout: { x: 0, y: 0, width: 100, height: 4 } },
    ],
    background: { color: '#000' },
  }
  const buffer = await renderFrame(frame, { brand: testBrand, dimensions: { width: 500, height: 500 } })
  const metadata = await sharp(buffer).metadata()
  expect(metadata.format).toBe('png')
  expect(metadata.width).toBe(500)
  expect(metadata.height).toBe(500)
})
