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

export const instagramCarouselTemplate: Template = {
  id: 'instagram-carousel',
  name: 'Instagram Carousel',
  platform: 'instagram',

  async renderSlide(params) {
    const { slide, index, total, brand, dimensions } = params
    const { width, height } = dimensions

    const bgColor = brand.visual.colors[0] ?? '#1a1a2e'
    const accentColor = brand.visual.colors[3] ?? brand.visual.colors[1] ?? '#e94560'
    const textColor = '#ffffff'
    const headingFont = brand.visual.fonts[0] ?? 'sans-serif'
    const bodyFont = brand.visual.fonts[1] ?? brand.visual.fonts[0] ?? 'sans-serif'

    const sidePad = 90
    const contentWidth = width - sidePad * 2

    const headingSize = 54
    const bodySize = 38
    const charsPerLine = Math.floor(contentWidth / (bodySize * 0.45))

    const elements: string[] = []

    // Background
    elements.push(`<rect width="${width}" height="${height}" fill="${bgColor}"/>`)

    // Left accent stripe
    elements.push(`<rect x="0" y="0" width="6" height="${height}" fill="${accentColor}"/>`)

    let y = 180

    // Slide number badge (top-right)
    elements.push(
      `<text x="${width - sidePad}" y="80" font-family="${escapeXml(bodyFont)}" font-size="28" fill="${textColor}" text-anchor="end" opacity="0.4">${index + 1}/${total}</text>`
    )

    // Heading
    if (slide.heading) {
      const headingLines = wrapText(slide.heading, Math.floor(contentWidth / (headingSize * 0.45)))
      for (const line of headingLines) {
        elements.push(
          `<text x="${sidePad}" y="${y}" font-family="${escapeXml(headingFont)}" font-size="${headingSize}" font-weight="bold" fill="${textColor}">${escapeXml(line)}</text>`
        )
        y += headingSize * 1.3
      }

      // Accent underline
      elements.push(`<rect x="${sidePad}" y="${y}" width="60" height="4" rx="2" fill="${accentColor}"/>`)
      y += 50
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
        `<text x="${sidePad}" y="${height - 80}" font-family="${escapeXml(bodyFont)}" font-size="26" fill="${textColor}" opacity="0.5">${escapeXml(slide.footnote)}</text>`
      )
    }

    // Swipe indicator on non-last slides
    if (index < total - 1) {
      const arrowX = width - 50
      const arrowY = height / 2
      elements.push(
        `<text x="${arrowX}" y="${arrowY}" font-family="${escapeXml(bodyFont)}" font-size="36" fill="${textColor}" text-anchor="middle" opacity="0.3">&gt;</text>`
      )
    }

    const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  ${elements.join('\n  ')}
</svg>`

    return await sharp(Buffer.from(svg)).png().toBuffer()
  },
}
