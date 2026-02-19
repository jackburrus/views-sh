import sharp from 'sharp'
import type { Template } from '../types.ts'
import type { Slide } from '../../renderers/types.ts'
import type { BrandPack } from '../../brand/types.ts'

function escapeXml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(' ')
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    if (current.length + word.length + 1 > maxChars) {
      if (current) lines.push(current)
      current = word
    } else {
      current = current ? `${current} ${word}` : word
    }
  }
  if (current) lines.push(current)
  return lines
}

export const devlogTemplate: Template = {
  id: 'tiktok-devlog',
  name: 'TikTok Devlog',
  platform: 'tiktok',

  async renderSlide(params) {
    const { slide, index, total, brand, dimensions } = params
    const { width, height } = dimensions

    const bgColor = '#0d1117' // GitHub dark
    const accentColor = brand.visual.colors[3] ?? brand.visual.colors[0] ?? '#e94560'
    const textColor = '#e6edf3'
    const dimColor = '#8b949e'
    const monoFont = brand.visual.fonts[1] ?? 'monospace'

    const topPad = 180
    const sidePad = 80
    const contentWidth = width - sidePad * 2

    const headingSize = 56
    const bodySize = 38
    const charsPerLine = Math.floor(contentWidth / (bodySize * 0.5))

    const elements: string[] = []

    // Top accent bar
    elements.push(`<rect x="0" y="0" width="${width}" height="4" fill="${accentColor}"/>`)

    // Terminal-style header
    elements.push(`<circle cx="${sidePad + 12}" cy="40" r="8" fill="#ff5f56"/>`)
    elements.push(`<circle cx="${sidePad + 38}" cy="40" r="8" fill="#ffbd2e"/>`)
    elements.push(`<circle cx="${sidePad + 64}" cy="40" r="8" fill="#27c93f"/>`)

    let y = topPad

    // Heading with prompt-style prefix
    if (slide.heading) {
      const headingLines = wrapText(slide.heading, Math.floor(contentWidth / (headingSize * 0.5)))
      for (let i = 0; i < headingLines.length; i++) {
        const prefix = i === 0 ? '$ ' : '  '
        elements.push(
          `<text x="${sidePad}" y="${y}" font-family="${escapeXml(monoFont)}" font-size="${headingSize}" font-weight="bold" fill="${accentColor}">${escapeXml(prefix)}</text>`
        )
        elements.push(
          `<text x="${sidePad + headingSize * 1.2}" y="${y}" font-family="${escapeXml(monoFont)}" font-size="${headingSize}" font-weight="bold" fill="${textColor}">${escapeXml(headingLines[i]!)}</text>`
        )
        y += headingSize * 1.4
      }
      y += 40
    }

    // Body with code-block style
    if (slide.body) {
      // Subtle background for code block
      const bodyLines = wrapText(slide.body, charsPerLine)
      const blockHeight = bodyLines.length * bodySize * 1.5 + 40
      elements.push(
        `<rect x="${sidePad - 20}" y="${y - 30}" width="${contentWidth + 40}" height="${blockHeight}" rx="8" fill="#161b22"/>`
      )

      for (const line of bodyLines) {
        elements.push(
          `<text x="${sidePad}" y="${y}" font-family="${escapeXml(monoFont)}" font-size="${bodySize}" fill="${textColor}">${escapeXml(line)}</text>`
        )
        y += bodySize * 1.5
      }
    }

    // Footnote
    if (slide.footnote) {
      elements.push(
        `<text x="${sidePad}" y="${height - 320}" font-family="${escapeXml(monoFont)}" font-size="28" fill="${dimColor}">// ${escapeXml(slide.footnote)}</text>`
      )
    }

    // Slide counter
    elements.push(
      `<text x="${width - sidePad}" y="${height - 40}" font-family="${escapeXml(monoFont)}" font-size="24" fill="${dimColor}" text-anchor="end">[${index + 1}/${total}]</text>`
    )

    const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${width}" height="${height}" fill="${bgColor}"/>
  ${elements.join('\n  ')}
</svg>`

    return await sharp(Buffer.from(svg)).png().toBuffer()
  },
}
