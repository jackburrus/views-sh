import sharp from 'sharp'
import type { Slide } from './types.ts'
import type { BrandPack } from '../brand/types.ts'

export type RenderSlideOptions = {
  slide: Slide
  index: number
  total: number
  brand: BrandPack
  dimensions: { width: number; height: number }
  safeZone?: { top: number; bottom: number }
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function wrapText(text: string, maxCharsPerLine: number): string[] {
  const words = text.split(' ')
  const lines: string[] = []
  let current = ''

  for (const word of words) {
    if (current.length + word.length + 1 > maxCharsPerLine) {
      if (current) lines.push(current)
      current = word
    } else {
      current = current ? `${current} ${word}` : word
    }
  }
  if (current) lines.push(current)
  return lines
}

export async function renderSlide(opts: RenderSlideOptions): Promise<Buffer> {
  const { slide, index, total, brand, dimensions, safeZone } = opts
  const { width, height } = dimensions

  const bgColor = slide.background ?? brand.visual.colors[0] ?? '#1a1a2e'
  const textColor = slide.textColor ?? '#ffffff'
  const headingFont = brand.visual.fonts[0] ?? 'sans-serif'
  const bodyFont = brand.visual.fonts[1] ?? brand.visual.fonts[0] ?? 'sans-serif'

  const topPad = safeZone?.top ?? 150
  const bottomPad = safeZone?.bottom ?? 300
  const sidePad = 80
  const contentWidth = width - sidePad * 2

  // Approximate chars per line based on font size
  const headingSize = 64
  const bodySize = 42
  const footnoteSize = 28
  const charsPerLineHeading = Math.floor(contentWidth / (headingSize * 0.5))
  const charsPerLineBody = Math.floor(contentWidth / (bodySize * 0.45))

  // Build SVG text elements
  const elements: string[] = []
  let y = topPad + 100

  // Heading
  if (slide.heading) {
    const headingLines = wrapText(slide.heading, charsPerLineHeading)
    for (const line of headingLines) {
      elements.push(
        `<text x="${width / 2}" y="${y}" font-family="${escapeXml(headingFont)}" font-size="${headingSize}" font-weight="bold" fill="${textColor}" text-anchor="middle">${escapeXml(line)}</text>`
      )
      y += headingSize * 1.3
    }
    y += 30
  }

  // Body
  if (slide.body) {
    const bodyLines = wrapText(slide.body, charsPerLineBody)
    for (const line of bodyLines) {
      elements.push(
        `<text x="${width / 2}" y="${y}" font-family="${escapeXml(bodyFont)}" font-size="${bodySize}" fill="${textColor}" text-anchor="middle" opacity="0.9">${escapeXml(line)}</text>`
      )
      y += bodySize * 1.4
    }
  }

  // Footnote (near bottom)
  if (slide.footnote) {
    const footnoteY = height - bottomPad - 20
    elements.push(
      `<text x="${width / 2}" y="${footnoteY}" font-family="${escapeXml(bodyFont)}" font-size="${footnoteSize}" fill="${textColor}" text-anchor="middle" opacity="0.6">${escapeXml(slide.footnote)}</text>`
    )
  }

  // Slide counter
  elements.push(
    `<text x="${width - sidePad}" y="${height - 40}" font-family="${escapeXml(bodyFont)}" font-size="24" fill="${textColor}" text-anchor="end" opacity="0.4">${index + 1}/${total}</text>`
  )

  const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${width}" height="${height}" fill="${bgColor}"/>
  ${elements.join('\n  ')}
</svg>`

  return await sharp(Buffer.from(svg))
    .png()
    .toBuffer()
}

export async function renderSlides(
  slides: Slide[],
  opts: {
    brand: BrandPack
    dimensions: { width: number; height: number }
    safeZone?: { top: number; bottom: number }
    outputDir: string
  },
): Promise<string[]> {
  const { mkdir } = await import('node:fs/promises')
  await mkdir(opts.outputDir, { recursive: true })

  const paths: string[] = []

  for (let i = 0; i < slides.length; i++) {
    const slide = slides[i]!
    const buffer = await renderSlide({
      slide,
      index: i,
      total: slides.length,
      brand: opts.brand,
      dimensions: opts.dimensions,
      safeZone: opts.safeZone,
    })

    const filename = `slide-${String(i + 1).padStart(2, '0')}.png`
    const path = `${opts.outputDir}/${filename}`
    await Bun.write(path, buffer)
    paths.push(path)
  }

  return paths
}
