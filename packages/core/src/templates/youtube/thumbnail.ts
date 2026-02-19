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

export const youtubeThumbnailTemplate: Template = {
  id: 'youtube-thumbnail',
  name: 'YouTube Thumbnail',
  platform: 'youtube',

  async renderSlide(params) {
    const { slide, brand, dimensions } = params
    const { width, height } = dimensions

    const bgColor = brand.visual.colors[0] ?? '#1a1a2e'
    const accentColor = brand.visual.colors[3] ?? '#e94560'
    const textColor = '#ffffff'
    const headingFont = brand.visual.fonts[0] ?? 'sans-serif'

    const sidePad = 80
    const contentWidth = width - sidePad * 2

    // YouTube thumbnails: big bold text, high contrast
    const headingSize = 96
    const bodySize = 48

    const elements: string[] = []

    // Gradient background
    elements.push(`<defs>
      <linearGradient id="bg" x1="0%" y1="100%" x2="100%" y2="0%">
        <stop offset="0%" style="stop-color:${bgColor};stop-opacity:1"/>
        <stop offset="100%" style="stop-color:${accentColor};stop-opacity:0.8"/>
      </linearGradient>
    </defs>`)
    elements.push(`<rect width="${width}" height="${height}" fill="url(#bg)"/>`)

    // Dark overlay for text readability
    elements.push(`<rect width="${width}" height="${height}" fill="black" opacity="0.3"/>`)

    let y = height / 2 - 60

    // Heading - BIG and bold (YouTube thumbnails are all about the heading)
    if (slide.heading) {
      const headingLines = wrapText(slide.heading.toUpperCase(), Math.floor(contentWidth / (headingSize * 0.5)))
      // Center vertically
      y = height / 2 - (headingLines.length * headingSize * 1.2) / 2

      for (const line of headingLines) {
        // Text shadow effect
        elements.push(
          `<text x="${width / 2 + 3}" y="${y + 3}" font-family="${escapeXml(headingFont)}" font-size="${headingSize}" font-weight="bold" fill="black" text-anchor="middle" opacity="0.5">${escapeXml(line)}</text>`
        )
        elements.push(
          `<text x="${width / 2}" y="${y}" font-family="${escapeXml(headingFont)}" font-size="${headingSize}" font-weight="bold" fill="${textColor}" text-anchor="middle">${escapeXml(line)}</text>`
        )
        y += headingSize * 1.2
      }
      y += 20
    }

    // Subtitle / body (smaller, below heading)
    if (slide.body && !slide.heading) {
      const bodyLines = wrapText(slide.body, Math.floor(contentWidth / (bodySize * 0.45)))
      for (const line of bodyLines) {
        elements.push(
          `<text x="${width / 2}" y="${y}" font-family="${escapeXml(headingFont)}" font-size="${bodySize}" fill="${textColor}" text-anchor="middle" opacity="0.9">${escapeXml(line)}</text>`
        )
        y += bodySize * 1.4
      }
    }

    // Bottom accent bar
    elements.push(`<rect x="0" y="${height - 8}" width="${width}" height="8" fill="${accentColor}"/>`)

    const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  ${elements.join('\n  ')}
</svg>`

    return await sharp(Buffer.from(svg)).png().toBuffer()
  },
}
