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

export const linkedinCarouselTemplate: Template = {
  id: 'linkedin-carousel',
  name: 'LinkedIn Carousel',
  platform: 'linkedin',

  async renderSlide(params) {
    const { slide, index, total, brand, dimensions } = params
    const { width, height } = dimensions

    const bgColor = '#ffffff'
    const primaryColor = brand.visual.colors[0] ?? '#1a1a2e'
    const textColor = '#1a1a2e'
    const headingFont = brand.visual.fonts[0] ?? 'sans-serif'
    const bodyFont = brand.visual.fonts[1] ?? brand.visual.fonts[0] ?? 'sans-serif'

    const sidePad = 100
    const contentWidth = width - sidePad * 2

    const headingSize = 52
    const bodySize = 36
    const charsPerLine = Math.floor(contentWidth / (bodySize * 0.45))

    const elements: string[] = []

    // Top accent bar
    elements.push(`<rect x="0" y="0" width="${width}" height="8" fill="${primaryColor}"/>`)

    let y = 200

    // Heading
    if (slide.heading) {
      const headingLines = wrapText(slide.heading, Math.floor(contentWidth / (headingSize * 0.45)))
      for (const line of headingLines) {
        elements.push(
          `<text x="${sidePad}" y="${y}" font-family="${escapeXml(headingFont)}" font-size="${headingSize}" font-weight="bold" fill="${textColor}">${escapeXml(line)}</text>`
        )
        y += headingSize * 1.3
      }
      y += 40

      // Underline accent
      elements.push(`<rect x="${sidePad}" y="${y - 30}" width="80" height="4" fill="${primaryColor}"/>`)
      y += 20
    }

    // Body
    if (slide.body) {
      const bodyLines = wrapText(slide.body, charsPerLine)
      for (const line of bodyLines) {
        elements.push(
          `<text x="${sidePad}" y="${y}" font-family="${escapeXml(bodyFont)}" font-size="${bodySize}" fill="${textColor}" opacity="0.8">${escapeXml(line)}</text>`
        )
        y += bodySize * 1.5
      }
    }

    // Slide number (bottom left)
    elements.push(
      `<text x="${sidePad}" y="${height - 60}" font-family="${escapeXml(bodyFont)}" font-size="28" fill="${textColor}" opacity="0.3">${index + 1} / ${total}</text>`
    )

    const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${width}" height="${height}" fill="${bgColor}"/>
  ${elements.join('\n  ')}
</svg>`

    return await sharp(Buffer.from(svg)).png().toBuffer()
  },
}
