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

export const instagramStoryTemplate: Template = {
  id: 'instagram-story',
  name: 'Instagram Story',
  platform: 'instagram',

  async renderSlide(params) {
    const { slide, index, total, brand, dimensions } = params
    const { width, height } = dimensions

    // Gradient-style background using brand colors
    const color1 = brand.visual.colors[0] ?? '#1a1a2e'
    const color2 = brand.visual.colors[2] ?? brand.visual.colors[1] ?? '#0f3460'
    const accentColor = brand.visual.colors[3] ?? '#e94560'
    const textColor = '#ffffff'
    const headingFont = brand.visual.fonts[0] ?? 'sans-serif'
    const bodyFont = brand.visual.fonts[1] ?? brand.visual.fonts[0] ?? 'sans-serif'

    const sidePad = 80
    const contentWidth = width - sidePad * 2

    const headingSize = 58
    const bodySize = 40
    const charsPerLine = Math.floor(contentWidth / (bodySize * 0.45))

    const elements: string[] = []

    // Gradient background
    elements.push(`<defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style="stop-color:${color1};stop-opacity:1"/>
        <stop offset="100%" style="stop-color:${color2};stop-opacity:1"/>
      </linearGradient>
    </defs>`)
    elements.push(`<rect width="${width}" height="${height}" fill="url(#bg)"/>`)

    // Safe zone for stories (top 200 for status bar, bottom 300 for swipe-up)
    let y = 300

    // Heading - large, bold, centered
    if (slide.heading) {
      const headingLines = wrapText(slide.heading, Math.floor(contentWidth / (headingSize * 0.45)))
      for (const line of headingLines) {
        elements.push(
          `<text x="${width / 2}" y="${y}" font-family="${escapeXml(headingFont)}" font-size="${headingSize}" font-weight="bold" fill="${textColor}" text-anchor="middle">${escapeXml(line)}</text>`
        )
        y += headingSize * 1.3
      }
      y += 30
    }

    // Accent divider
    elements.push(
      `<rect x="${width / 2 - 40}" y="${y}" width="80" height="4" rx="2" fill="${accentColor}"/>`
    )
    y += 50

    // Body
    if (slide.body) {
      const bodyLines = wrapText(slide.body, charsPerLine)
      for (const line of bodyLines) {
        elements.push(
          `<text x="${width / 2}" y="${y}" font-family="${escapeXml(bodyFont)}" font-size="${bodySize}" fill="${textColor}" text-anchor="middle" opacity="0.9">${escapeXml(line)}</text>`
        )
        y += bodySize * 1.5
      }
    }

    // Footnote
    if (slide.footnote) {
      elements.push(
        `<text x="${width / 2}" y="${height - 340}" font-family="${escapeXml(bodyFont)}" font-size="28" fill="${textColor}" text-anchor="middle" opacity="0.5">${escapeXml(slide.footnote)}</text>`
      )
    }

    // Progress dots
    const dotY = height - 60
    const dotSpacing = 20
    const dotsWidth = (total - 1) * dotSpacing
    const dotStartX = width / 2 - dotsWidth / 2
    for (let i = 0; i < total; i++) {
      const fill = i === index ? accentColor : `${textColor}`
      const opacity = i === index ? '1' : '0.3'
      elements.push(
        `<circle cx="${dotStartX + i * dotSpacing}" cy="${dotY}" r="4" fill="${fill}" opacity="${opacity}"/>`
      )
    }

    const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  ${elements.join('\n  ')}
</svg>`

    return await sharp(Buffer.from(svg)).png().toBuffer()
  },
}
