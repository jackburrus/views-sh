import sharp from 'sharp'
import type { Frame } from './types.ts'
import type { BrandPack } from '../brand/types.ts'
import { resolveFrame } from './resolver.ts'
import { buildFrameSvg } from './svg.ts'

export type RenderFrameOptions = {
  brand: BrandPack
  dimensions: { width: number; height: number }
}

/** Render a single Frame to a PNG Buffer */
export async function renderFrame(frame: Frame, opts: RenderFrameOptions): Promise<Buffer> {
  const { brand, dimensions } = opts
  const resolved = resolveFrame(frame, brand, dimensions)
  const width = resolved.width ?? dimensions.width
  const height = resolved.height ?? dimensions.height

  const svg = buildFrameSvg(resolved.elements, width, height, resolved.background)
  let pipeline = sharp(Buffer.from(svg)).png()

  // Composite image elements that need raster overlays
  const imageOverlays = collectImageOverlays(resolved, width, height)
  if (imageOverlays.length > 0) {
    const overlays = await Promise.all(
      imageOverlays.map(async (overlay) => {
        const imgBuffer = await loadImage(overlay.src)
        const resized = await sharp(imgBuffer)
          .resize(Math.round(overlay.width), Math.round(overlay.height), {
            fit: overlay.fit === 'cover' ? 'cover' : overlay.fit === 'contain' ? 'inside' : 'fill',
          })
          .toBuffer()
        return {
          input: resized,
          left: Math.round(overlay.x),
          top: Math.round(overlay.y),
        }
      })
    )
    const base = await pipeline.toBuffer()
    pipeline = sharp(base).composite(overlays).png()
  }

  return pipeline.toBuffer()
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

type ImageOverlay = {
  src: string
  x: number
  y: number
  width: number
  height: number
  fit: 'cover' | 'contain' | 'fill' | 'none'
}

function collectImageOverlays(frame: Frame, width: number, height: number): ImageOverlay[] {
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
      })
    }
    if (el.type === 'container') {
      // Recurse into containers
      overlays.push(...collectImageOverlays({ elements: el.elements }, width, height))
    }
  }
  return overlays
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
