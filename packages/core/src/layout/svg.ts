import type { TextElement, ImageElement, ShapeElement, ContainerElement, LayoutElement, Background } from './types.ts'

/** Escape XML special characters */
export function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/** Word-wrap text to fit a max character width */
export function wrapText(text: string, maxCharsPerLine: number): string[] {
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

type ResolvedPosition = { x: number; y: number; width: number; height: number }

function resolvePosition(
  layout: LayoutElement['layout'],
  parentWidth: number,
  parentHeight: number,
): ResolvedPosition {
  const result: ResolvedPosition = { x: 0, y: 0, width: parentWidth, height: parentHeight }

  if (!layout) return result

  result.x = resolveValue(layout.x, parentWidth) ?? 0
  result.y = resolveValue(layout.y, parentHeight) ?? 0
  result.width = resolveValue(layout.width, parentWidth) ?? parentWidth
  result.height = resolveValue(layout.height, parentHeight) ?? parentHeight

  return result
}

function resolveValue(val: number | string | undefined, parentSize: number): number | undefined {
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

function renderTextSvg(
  el: TextElement,
  parentWidth: number,
  parentHeight: number,
): string {
  const pos = resolvePosition(el.layout, parentWidth, parentHeight)
  const style = el.style ?? {}
  const family = style.family ?? 'sans-serif'
  const size = style.size ?? 32
  const weight = style.weight ?? 'normal'
  const color = style.color ?? '#ffffff'
  const align = style.align ?? 'left'
  const opacity = style.opacity ?? 1
  const lineHeight = style.lineHeight ?? 1.4

  const textAnchor = align === 'center' ? 'middle' : align === 'right' ? 'end' : 'start'
  const charsPerLine = Math.floor(pos.width / (size * 0.5)) || 40
  const lines = wrapText(el.content, charsPerLine)
  const maxLines = style.maxLines ?? lines.length

  let anchorX = pos.x
  if (align === 'center') anchorX = pos.x + pos.width / 2
  else if (align === 'right') anchorX = pos.x + pos.width

  const elements: string[] = []
  for (let i = 0; i < Math.min(lines.length, maxLines); i++) {
    const ly = pos.y + i * size * lineHeight
    elements.push(
      `<text x="${anchorX}" y="${ly}" font-family="${escapeXml(family)}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${textAnchor}" opacity="${opacity}">${escapeXml(lines[i]!)}</text>`
    )
  }
  return elements.join('\n  ')
}

function renderImageSvg(
  el: ImageElement,
  parentWidth: number,
  parentHeight: number,
): string {
  const pos = resolvePosition(el.layout, parentWidth, parentHeight)
  const opacity = el.opacity ?? 1
  const preserveAspectRatio = el.fit === 'cover' ? 'xMidYMid slice'
    : el.fit === 'contain' ? 'xMidYMid meet'
    : el.fit === 'fill' ? 'none'
    : 'xMidYMid meet'

  let clip = ''
  if (el.borderRadius) {
    const clipId = `clip-${Math.random().toString(36).slice(2, 8)}`
    clip = `<defs><clipPath id="${clipId}"><rect x="${pos.x}" y="${pos.y}" width="${pos.width}" height="${pos.height}" rx="${el.borderRadius}"/></clipPath></defs>`
    return `${clip}<image href="${escapeXml(el.src)}" x="${pos.x}" y="${pos.y}" width="${pos.width}" height="${pos.height}" preserveAspectRatio="${preserveAspectRatio}" opacity="${opacity}" clip-path="url(#${clipId})"/>`
  }

  return `<image href="${escapeXml(el.src)}" x="${pos.x}" y="${pos.y}" width="${pos.width}" height="${pos.height}" preserveAspectRatio="${preserveAspectRatio}" opacity="${opacity}"/>`
}

function renderShapeSvg(
  el: ShapeElement,
  parentWidth: number,
  parentHeight: number,
): string {
  const pos = resolvePosition(el.layout, parentWidth, parentHeight)
  const fill = el.fill ?? 'none'
  const stroke = el.stroke ?? 'none'
  const strokeWidth = el.strokeWidth ?? 0
  const opacity = el.opacity ?? 1

  if (el.shape === 'circle') {
    const cx = pos.x + pos.width / 2
    const cy = pos.y + pos.height / 2
    const r = Math.min(pos.width, pos.height) / 2
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" opacity="${opacity}"/>`
  }

  if (el.shape === 'line') {
    return `<line x1="${pos.x}" y1="${pos.y}" x2="${pos.x + pos.width}" y2="${pos.y + pos.height}" stroke="${stroke || fill}" stroke-width="${strokeWidth || 2}" opacity="${opacity}"/>`
  }

  // rect
  const rx = el.borderRadius ?? 0
  return `<rect x="${pos.x}" y="${pos.y}" width="${pos.width}" height="${pos.height}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" opacity="${opacity}"/>`
}

function renderContainerSvg(
  el: ContainerElement,
  parentWidth: number,
  parentHeight: number,
): string {
  const pos = resolvePosition(el.layout, parentWidth, parentHeight)
  const direction = el.direction ?? 'column'
  const gap = el.gap ?? 0
  const elements: string[] = []
  const childCount = el.elements.length

  if (childCount === 0) return ''

  const availableSize = direction === 'row'
    ? pos.width - gap * (childCount - 1)
    : pos.height - gap * (childCount - 1)
  const childSize = availableSize / childCount

  for (let i = 0; i < childCount; i++) {
    const child = el.elements[i]!
    const offsetX = direction === 'row' ? i * (childSize + gap) : 0
    const offsetY = direction === 'column' ? i * (childSize + gap) : 0
    const childWidth = direction === 'row' ? childSize : pos.width
    const childHeight = direction === 'column' ? childSize : pos.height

    const translated = `<g transform="translate(${pos.x + offsetX},${pos.y + offsetY})">${renderElementSvg(child, childWidth, childHeight)}</g>`
    elements.push(translated)
  }

  return elements.join('\n  ')
}

/** Render a single layout element to SVG string */
export function renderElementSvg(
  el: LayoutElement,
  parentWidth: number,
  parentHeight: number,
): string {
  switch (el.type) {
    case 'text': return renderTextSvg(el, parentWidth, parentHeight)
    case 'image': return renderImageSvg(el, parentWidth, parentHeight)
    case 'shape': return renderShapeSvg(el, parentWidth, parentHeight)
    case 'container': return renderContainerSvg(el, parentWidth, parentHeight)
  }
}

/** Render a background to SVG string */
export function renderBackgroundSvg(
  bg: Background | undefined,
  width: number,
  height: number,
): string {
  if (!bg) return `<rect width="${width}" height="${height}" fill="#000000"/>`

  const parts: string[] = []

  if (bg.gradient) {
    const gradId = `bg-grad-${Math.random().toString(36).slice(2, 8)}`
    if (bg.gradient.type === 'linear') {
      const angle = bg.gradient.angle ?? 180
      const rad = (angle * Math.PI) / 180
      const x1 = 50 - Math.sin(rad) * 50
      const y1 = 50 + Math.cos(rad) * 50
      const x2 = 50 + Math.sin(rad) * 50
      const y2 = 50 - Math.cos(rad) * 50
      const stops = bg.gradient.stops.map(s =>
        `<stop offset="${s.offset * 100}%" style="stop-color:${s.color};stop-opacity:${s.opacity ?? 1}"/>`
      ).join('')
      parts.push(`<defs><linearGradient id="${gradId}" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%">${stops}</linearGradient></defs>`)
      parts.push(`<rect width="${width}" height="${height}" fill="url(#${gradId})"/>`)
    } else {
      const stops = bg.gradient.stops.map(s =>
        `<stop offset="${s.offset * 100}%" style="stop-color:${s.color};stop-opacity:${s.opacity ?? 1}"/>`
      ).join('')
      parts.push(`<defs><radialGradient id="${gradId}">${stops}</radialGradient></defs>`)
      parts.push(`<rect width="${width}" height="${height}" fill="url(#${gradId})"/>`)
    }
  } else if (bg.color) {
    parts.push(`<rect width="${width}" height="${height}" fill="${bg.color}"/>`)
  } else {
    parts.push(`<rect width="${width}" height="${height}" fill="#000000"/>`)
  }

  return parts.join('\n  ')
}

/** Build a complete SVG document from a list of elements with a background */
export function buildFrameSvg(
  elements: LayoutElement[],
  width: number,
  height: number,
  background?: Background,
): string {
  const bgSvg = renderBackgroundSvg(background, width, height)
  const elementsSvg = elements.map(el => renderElementSvg(el, width, height)).join('\n  ')

  return `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
  ${bgSvg}
  ${elementsSvg}
</svg>`
}
