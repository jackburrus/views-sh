import sharp from 'sharp'
import type { Template } from '../types.ts'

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

export const twitterCardTemplate: Template = {
  id: 'twitter-card',
  name: 'Twitter / X Card',
  platform: 'twitter',

  async renderSlide(params) {
    const { slide, index, total, brand, dimensions } = params
    const { width, height } = dimensions

    const bgColor = '#15202b' // Twitter dark mode
    const accentColor = brand.visual.colors[3] ?? '#1d9bf0' // Twitter blue default
    const textColor = '#e7e9ea'
    const dimColor = '#71767b'
    const headingFont = brand.visual.fonts[0] ?? 'sans-serif'
    const bodyFont = brand.visual.fonts[1] ?? brand.visual.fonts[0] ?? 'sans-serif'

    const sidePad = 80
    const contentWidth = width - sidePad * 2

    const headingSize = 52
    const bodySize = 36
    const charsPerLine = Math.floor(contentWidth / (bodySize * 0.45))

    const elements: string[] = []

    // Background
    elements.push(`<rect width="${width}" height="${height}" fill="${bgColor}"/>`)

    // Top border
    elements.push(`<rect x="0" y="0" width="${width}" height="4" fill="${accentColor}"/>`)

    let y = 160

    // Heading
    if (slide.heading) {
      const headingLines = wrapText(slide.heading, Math.floor(contentWidth / (headingSize * 0.45)))
      for (const line of headingLines) {
        elements.push(
          `<text x="${sidePad}" y="${y}" font-family="${escapeXml(headingFont)}" font-size="${headingSize}" font-weight="bold" fill="${textColor}">${escapeXml(line)}</text>`
        )
        y += headingSize * 1.3
      }
      y += 30
    }

    // Body
    if (slide.body) {
      const bodyLines = wrapText(slide.body, charsPerLine)
      for (const line of bodyLines) {
        elements.push(
          `<text x="${sidePad}" y="${y}" font-family="${escapeXml(bodyFont)}" font-size="${bodySize}" fill="${textColor}" opacity="0.85">${escapeXml(line)}</text>`
        )
        y += bodySize * 1.5
      }
    }

    // Footnote
    if (slide.footnote) {
      elements.push(
        `<text x="${sidePad}" y="${height - 80}" font-family="${escapeXml(bodyFont)}" font-size="26" fill="${dimColor}">${escapeXml(slide.footnote)}</text>`
      )
    }

    // Slide counter (bottom right)
    if (total > 1) {
      elements.push(
        `<text x="${width - sidePad}" y="${height - 40}" font-family="${escapeXml(bodyFont)}" font-size="24" fill="${dimColor}" text-anchor="end">${index + 1}/${total}</text>`
      )
    }

    const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  ${elements.join('\n  ')}
</svg>`

    return await sharp(Buffer.from(svg)).png().toBuffer()
  },
}
