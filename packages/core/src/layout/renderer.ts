import sharp from 'sharp'
import type { Frame, LayoutElement, ImageFilters, BlendMode } from './types.ts'
import type { BrandPack } from '../brand/types.ts'
import { resolveFrame } from './resolver.ts'
import { buildFrameSvg, renderBackgroundSvg, renderElementSvg } from './svg.ts'

export type RenderFrameOptions = {
  brand: BrandPack
  dimensions: { width: number; height: number }
}

// Map our blend mode names to sharp blend modes
const SHARP_BLEND_MAP: Record<string, string> = {
  'normal': 'over',
  'multiply': 'multiply',
  'screen': 'screen',
  'overlay': 'overlay',
  'darken': 'darken',
  'lighten': 'lighten',
  'color-dodge': 'colour-dodge',
  'color-burn': 'colour-burn',
  'hard-light': 'hard-light',
  'soft-light': 'soft-light',
  'difference': 'difference',
  'exclusion': 'exclusion',
}

// Sepia recomb matrix
const SEPIA_MATRIX = [
  [0.393, 0.769, 0.189],
  [0.349, 0.686, 0.168],
  [0.272, 0.534, 0.131],
] as const

/** Render a single Frame to a PNG Buffer */
export async function renderFrame(frame: Frame, opts: RenderFrameOptions): Promise<Buffer> {
  const { brand, dimensions } = opts
  const resolved = resolveFrame(frame, brand, dimensions)
  const width = resolved.width ?? dimensions.width
  const height = resolved.height ?? dimensions.height

  let buffer: Buffer

  // Phase 5: Background image compositing
  if (resolved.background?.image) {
    buffer = await renderWithBackgroundImage(resolved, width, height)
  } else {
    buffer = await renderStandard(resolved, width, height)
  }

  // Phase 6: Post-processing
  if (resolved.postProcess) {
    buffer = await applyPostProcessing(buffer, width, height, resolved.postProcess)
  }

  return buffer
}

/** Standard render path: SVG first, then composite image overlays */
async function renderStandard(resolved: Frame, width: number, height: number): Promise<Buffer> {
  // Build layer groups for proper compositing order
  const groups = buildLayerGroups(resolved.elements)

  if (groups.length === 0 || (groups.length === 1 && groups[0]!.type === 'svg')) {
    // Simple path: everything is SVG, no raster blend modes
    const svg = buildFrameSvg(resolved.elements, width, height, resolved.background)
    let pipeline = sharp(Buffer.from(svg)).png()

    const imageOverlays = collectImageOverlays(resolved, width, height)
    if (imageOverlays.length > 0) {
      const overlays = await processImageOverlays(imageOverlays)
      const base = await pipeline.toBuffer()
      pipeline = sharp(base).composite(overlays).png()
    }

    return pipeline.toBuffer()
  }

  // Complex path: layer grouping with blend modes
  return renderLayerGroups(groups, resolved.background, width, height)
}

/** Render with a background image */
async function renderWithBackgroundImage(resolved: Frame, width: number, height: number): Promise<Buffer> {
  const bgImage = resolved.background!.image!

  // Load and process background image
  let bgBuffer = await loadImage(bgImage.src)
  let bgPipeline = sharp(bgBuffer).resize(width, height, {
    fit: bgImage.fit === 'contain' ? 'inside' : bgImage.fit === 'fill' ? 'fill' : 'cover',
    position: 'center',
  })

  // Apply background image filters
  if (bgImage.filters) {
    bgPipeline = applyImageFilters(bgPipeline, bgImage.filters)
  }

  // Apply background image blur (frosted glass)
  if (bgImage.blur) {
    bgPipeline = bgPipeline.blur(bgImage.blur)
  }

  // Ensure exact dimensions (cover may not match)
  bgPipeline = bgPipeline.resize(width, height, { fit: 'cover' })

  bgBuffer = await bgPipeline.png().toBuffer()

  // Apply opacity if < 1
  if (bgImage.opacity !== undefined && bgImage.opacity < 1) {
    const alpha = Math.round(bgImage.opacity * 255)
    // Create an alpha mask and composite
    const alphaMask = await sharp({
      create: { width, height, channels: 4, background: { r: 255, g: 255, b: 255, alpha: alpha / 255 } },
    }).png().toBuffer()
    bgBuffer = await sharp(bgBuffer)
      .composite([{ input: alphaMask, blend: 'dest-in' }])
      .png().toBuffer()
  }

  let buffer = bgBuffer

  // Overlay color/gradient background on top (if specified alongside image)
  if (resolved.background?.color || resolved.background?.gradient) {
    const bgSvg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">${renderBackgroundSvg({ color: resolved.background.color, gradient: resolved.background.gradient }, width, height)}</svg>`
    const bgSvgBuffer = await sharp(Buffer.from(bgSvg)).png().toBuffer()
    buffer = await sharp(buffer).composite([{ input: bgSvgBuffer, blend: 'over' }]).png().toBuffer()
  }

  // Phase 5: Overlay
  if (resolved.background?.overlay) {
    const { color, opacity } = resolved.background.overlay
    const overlaySvg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"><rect width="${width}" height="${height}" fill="${color}" opacity="${opacity}"/></svg>`
    const overlayBuffer = await sharp(Buffer.from(overlaySvg)).png().toBuffer()
    buffer = await sharp(buffer).composite([{ input: overlayBuffer, blend: 'over' }]).png().toBuffer()
  }

  // Render elements as transparent SVG layer
  const elementsSvg = buildFrameSvg(resolved.elements, width, height, undefined)
  // Replace the default black background with transparent
  const transparentSvg = elementsSvg.replace(
    /<rect width="\d+" height="\d+" fill="#000000"\/>/,
    `<rect width="${width}" height="${height}" fill="none"/>`
  )
  const elementsBuffer = await sharp(Buffer.from(transparentSvg)).png().toBuffer()

  // Composite elements on background
  buffer = await sharp(buffer).composite([{ input: elementsBuffer, blend: 'over' }]).png().toBuffer()

  // Composite raster image overlays
  const imageOverlays = collectImageOverlays({ elements: resolved.elements }, width, height)
  if (imageOverlays.length > 0) {
    const overlays = await processImageOverlays(imageOverlays)
    buffer = await sharp(buffer).composite(overlays).png().toBuffer()
  }

  return buffer
}

// --- Layer grouping ---

type LayerGroup =
  | { type: 'svg'; elements: LayoutElement[] }
  | { type: 'raster'; element: LayoutElement }

function buildLayerGroups(elements: LayoutElement[]): LayerGroup[] {
  const groups: LayerGroup[] = []
  let currentSvgElements: LayoutElement[] = []

  for (const el of elements) {
    const needsRaster = elementNeedsRasterCompositing(el)

    if (needsRaster) {
      if (currentSvgElements.length > 0) {
        groups.push({ type: 'svg', elements: [...currentSvgElements] })
        currentSvgElements = []
      }
      groups.push({ type: 'raster', element: el })
    } else {
      currentSvgElements.push(el)
    }
  }

  if (currentSvgElements.length > 0) {
    groups.push({ type: 'svg', elements: currentSvgElements })
  }

  return groups
}

function elementNeedsRasterCompositing(el: LayoutElement): boolean {
  if (el.type === 'image' && !el.src.startsWith('data:')) {
    // Images with blend modes or filters need raster
    if (el.blendMode && el.blendMode !== 'normal') return true
    if (el.filters) return true
    if (el.tint) return true
    if (el.mask) return true
  }
  if ('effects' in el && el.effects?.blendMode && el.effects.blendMode !== 'normal') return true
  return false
}

async function renderLayerGroups(groups: LayerGroup[], background: Frame['background'], width: number, height: number): Promise<Buffer> {
  // Start with background
  const bgSvg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">${renderBackgroundSvg(background, width, height)}</svg>`
  let buffer = await sharp(Buffer.from(bgSvg)).png().toBuffer()

  for (const group of groups) {
    if (group.type === 'svg') {
      // Render SVG group as transparent layer
      const svgParts = group.elements.map(el => renderElementSvg(el, width, height)).join('\n  ')
      const layerSvg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><rect width="${width}" height="${height}" fill="none"/>${svgParts}</svg>`
      const layerBuffer = await sharp(Buffer.from(layerSvg)).png().toBuffer()
      buffer = await sharp(buffer).composite([{ input: layerBuffer, blend: 'over' }]).png().toBuffer()
    } else {
      // Raster element (typically an image with blend mode/filters)
      const el = group.element
      if (el.type === 'image' && !el.src.startsWith('data:')) {
        const overlay = collectImageOverlays({ elements: [el] }, width, height)[0]
        if (overlay) {
          const processed = await processImageOverlays([overlay])
          if (processed.length > 0) {
            buffer = await sharp(buffer).composite(processed).png().toBuffer()
          }
        }
      }
    }
  }

  return buffer
}

// --- Post-processing ---

async function applyPostProcessing(
  buffer: Buffer,
  width: number,
  height: number,
  postProcess: NonNullable<Frame['postProcess']>,
): Promise<Buffer> {
  let result = buffer

  // Color grading
  if (postProcess.colorGrade) {
    const cg = postProcess.colorGrade
    let pipeline = sharp(result)

    const modulate: { brightness?: number; saturation?: number; hue?: number } = {}
    if (cg.brightness !== undefined) modulate.brightness = cg.brightness
    if (cg.saturation !== undefined) modulate.saturation = cg.saturation
    if (cg.hue !== undefined) modulate.hue = cg.hue
    if (Object.keys(modulate).length > 0) {
      pipeline = pipeline.modulate(modulate)
    }

    if (cg.gamma !== undefined) {
      pipeline = pipeline.gamma(cg.gamma)
    }

    result = await pipeline.png().toBuffer()
  }

  // Vignette: radial gradient mask composited with multiply
  if (postProcess.vignette) {
    const { intensity, radius } = postProcess.vignette
    const vignetteOpacity = Math.min(1, Math.max(0, intensity))
    const r = Math.min(1, Math.max(0, radius))
    const vignetteSvg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="vig">
          <stop offset="${r * 100}%" style="stop-color:black;stop-opacity:0"/>
          <stop offset="100%" style="stop-color:black;stop-opacity:${vignetteOpacity}"/>
        </radialGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#vig)"/>
    </svg>`
    const vignetteBuffer = await sharp(Buffer.from(vignetteSvg)).png().toBuffer()
    result = await sharp(result)
      .composite([{ input: vignetteBuffer, blend: 'multiply' }])
      .png().toBuffer()
  }

  // Grain: noise overlay composited with soft-light
  if (postProcess.grain) {
    const { intensity } = postProcess.grain
    // Create noise using sharp's create with random-seeded pattern
    const grainSize = Math.max(1, Math.round(intensity * 50))
    // Create a small noise pattern and tile it
    const noiseBuffer = await sharp({
      create: {
        width: Math.min(width, 256),
        height: Math.min(height, 256),
        channels: 4,
        background: { r: 128, g: 128, b: 128, alpha: Math.round(intensity * 255) },
        noise: { type: 'gaussian', mean: 128, sigma: grainSize },
      },
    }).resize(width, height, { fit: 'fill' }).png().toBuffer()

    result = await sharp(result)
      .composite([{ input: noiseBuffer, blend: 'soft-light' }])
      .png().toBuffer()
  }

  return result
}

// --- Image overlay processing ---

type ImageOverlay = {
  src: string
  x: number
  y: number
  width: number
  height: number
  fit: 'cover' | 'contain' | 'fill' | 'none'
  opacity?: number
  borderRadius?: number
  filters?: ImageFilters
  crop?: { focus?: 'entropy' | 'attention' | 'center' }
  tint?: string
  mask?: string
  blendMode?: BlendMode
}

function collectImageOverlays(frame: Pick<Frame, 'elements'>, width: number, height: number): ImageOverlay[] {
  const overlays: ImageOverlay[] = []
  for (const el of frame.elements) {
    if (el.type === 'image' && !el.src.startsWith('data:')) {
      const layout = el.layout ?? {}
      const x = resolveAbsolute(layout.x, width)
      const y = resolveAbsolute(layout.y, height)
      const w = resolveAbsolute(layout.width, width) ?? width
      const h = resolveAbsolute(layout.height, height) ?? height
      overlays.push({
        src: el.src,
        x: x ?? 0,
        y: y ?? 0,
        width: w,
        height: h,
        fit: el.fit ?? 'cover',
        opacity: el.opacity,
        borderRadius: el.borderRadius,
        filters: el.filters,
        crop: el.crop,
        tint: el.tint,
        mask: el.mask,
        blendMode: el.blendMode,
      })
    }
    if (el.type === 'container') {
      // Recurse into containers
      overlays.push(...collectImageOverlays({ elements: el.elements }, width, height))
    }
  }
  return overlays
}

async function processImageOverlays(overlays: ImageOverlay[]): Promise<Array<{ input: Buffer; left: number; top: number; blend?: any }>> {
  return Promise.all(
    overlays.map(async (overlay) => {
      const imgBuffer = await loadImage(overlay.src)
      const w = Math.round(overlay.width)
      const h = Math.round(overlay.height)

      // Smart crop position
      let position: string | undefined
      if (overlay.crop?.focus) {
        if (overlay.crop.focus === 'entropy') position = 'entropy'
        else if (overlay.crop.focus === 'attention') position = 'attention'
        else position = 'centre'
      }

      let pipeline = sharp(imgBuffer)
        .resize(w, h, {
          fit: overlay.fit === 'cover' ? 'cover' : overlay.fit === 'contain' ? 'inside' : 'fill',
          position: position || 'centre',
        })

      // Phase 3: Image filters
      if (overlay.filters) {
        pipeline = applyImageFilters(pipeline, overlay.filters)
      }

      // Phase 3: Tint
      if (overlay.tint) {
        pipeline = pipeline.tint(overlay.tint as any)
      }

      let processed = await pipeline.png().toBuffer()

      // Phase 3: Border radius mask (raster precision)
      if (overlay.borderRadius && overlay.borderRadius > 0) {
        const maskSvg = `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg"><rect width="${w}" height="${h}" rx="${overlay.borderRadius}" fill="white"/></svg>`
        const maskBuffer = await sharp(Buffer.from(maskSvg)).resize(w, h).greyscale().png().toBuffer()
        processed = await sharp(processed)
          .composite([{ input: maskBuffer, blend: 'dest-in' }])
          .png().toBuffer()
      }

      // Phase 3: External mask
      if (overlay.mask) {
        const maskImgBuffer = await loadImage(overlay.mask)
        const maskBuffer = await sharp(maskImgBuffer).resize(w, h).greyscale().png().toBuffer()
        processed = await sharp(processed)
          .composite([{ input: maskBuffer, blend: 'dest-in' }])
          .png().toBuffer()
      }

      // Apply opacity
      if (overlay.opacity !== undefined && overlay.opacity < 1) {
        processed = await sharp(processed)
          .ensureAlpha(overlay.opacity)
          .png().toBuffer()
      }

      // Blend mode
      const blend = overlay.blendMode ? (SHARP_BLEND_MAP[overlay.blendMode] ?? 'over') : 'over'

      return {
        input: processed,
        left: Math.round(overlay.x),
        top: Math.round(overlay.y),
        blend,
      }
    })
  )
}

/** Apply image filters to a sharp pipeline */
function applyImageFilters(pipeline: sharp.Sharp, filters: ImageFilters): sharp.Sharp {
  if (filters.grayscale) {
    pipeline = pipeline.greyscale()
  }

  if (filters.blur && filters.blur > 0) {
    pipeline = pipeline.blur(filters.blur > 0.3 ? filters.blur : 0.3)
  }

  // Modulate: brightness, saturation, hue
  const modulate: { brightness?: number; saturation?: number; hue?: number } = {}
  if (filters.brightness !== undefined) modulate.brightness = filters.brightness
  if (filters.saturation !== undefined) modulate.saturation = filters.saturation
  if (filters.hue !== undefined) modulate.hue = filters.hue
  if (Object.keys(modulate).length > 0) {
    pipeline = pipeline.modulate(modulate)
  }

  // Sepia via recomb matrix
  if (filters.sepia) {
    pipeline = pipeline.recomb([
      [SEPIA_MATRIX[0][0], SEPIA_MATRIX[0][1], SEPIA_MATRIX[0][2]],
      [SEPIA_MATRIX[1][0], SEPIA_MATRIX[1][1], SEPIA_MATRIX[1][2]],
      [SEPIA_MATRIX[2][0], SEPIA_MATRIX[2][1], SEPIA_MATRIX[2][2]],
    ])
  }

  // Contrast via linear
  if (filters.contrast !== undefined && filters.contrast !== 1) {
    const a = filters.contrast
    const b = 128 * (1 - a)
    pipeline = pipeline.linear(a, b)
  }

  return pipeline
}

function resolveAbsolute(val: number | string | undefined, parentSize: number): number | undefined {
  if (val === undefined) return undefined
  if (typeof val === 'number') return val
  if (val === 'center') return parentSize / 2
  if (val === 'start') return 0
  if (val === 'end') return parentSize
  if (typeof val === 'string' && val.endsWith('%')) {
    return (parseFloat(val) / 100) * parentSize
  }
  return undefined
}

async function loadImage(src: string): Promise<Buffer> {
  if (src.startsWith('http://') || src.startsWith('https://')) {
    const res = await fetch(src)
    return Buffer.from(await res.arrayBuffer())
  }
  return Buffer.from(await Bun.file(src).arrayBuffer())
}

/** Render multiple frames to PNG files in a directory */
export async function renderFrames(
  frames: Frame[],
  opts: RenderFrameOptions & { outputDir: string },
): Promise<string[]> {
  const { mkdir } = await import('node:fs/promises')
  await mkdir(opts.outputDir, { recursive: true })

  const paths: string[] = []

  for (let i = 0; i < frames.length; i++) {
    const buffer = await renderFrame(frames[i]!, opts)
    const filename = `frame-${String(i + 1).padStart(2, '0')}.png`
    const path = `${opts.outputDir}/${filename}`
    await Bun.write(path, buffer)
    paths.push(path)
  }

  return paths
}
