import type { TextElement, ImageElement, ShapeElement, ContainerElement, LayoutElement, Background, ElementEffects, GradientFill } from './types.ts'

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

// --- Filter ID counter (reset per buildFrameSvg call) ---

let filterIdCounter = 0

function nextFilterId(): string {
  return `fx-${filterIdCounter++}`
}

// --- Gradient helper (shared between background and shape fills) ---

function buildGradientDef(gradient: { type: 'linear' | 'radial'; angle?: number; stops: Array<{ offset: number; color: string; opacity?: number }> }, id: string): string {
  if (gradient.type === 'linear') {
    const angle = gradient.angle ?? 180
    const rad = (angle * Math.PI) / 180
    const x1 = 50 - Math.sin(rad) * 50
    const y1 = 50 + Math.cos(rad) * 50
    const x2 = 50 + Math.sin(rad) * 50
    const y2 = 50 - Math.cos(rad) * 50
    const stops = gradient.stops.map(s =>
      `<stop offset="${s.offset * 100}%" style="stop-color:${s.color};stop-opacity:${s.opacity ?? 1}"/>`
    ).join('')
    return `<linearGradient id="${id}" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%">${stops}</linearGradient>`
  } else {
    const stops = gradient.stops.map(s =>
      `<stop offset="${s.offset * 100}%" style="stop-color:${s.color};stop-opacity:${s.opacity ?? 1}"/>`
    ).join('')
    return `<radialGradient id="${id}">${stops}</radialGradient>`
  }
}

// --- Phase 1: Effects SVG builders ---

type EffectsSvgResult = {
  defs: string
  filterAttr: string
  transformAttr: string
  styleAttr: string
}

function buildEffectsSvg(effects: ElementEffects | undefined): EffectsSvgResult {
  const result: EffectsSvgResult = { defs: '', filterAttr: '', transformAttr: '', styleAttr: '' }
  if (!effects) return result

  const filterParts: string[] = []
  let filterId = ''

  // Drop shadow
  if (effects.dropShadow) {
    if (!filterId) filterId = nextFilterId()
    const ds = effects.dropShadow
    const parts: string[] = []
    if (ds.spread && ds.spread > 0) {
      parts.push(`<feMorphology operator="dilate" radius="${ds.spread}" in="SourceAlpha" result="spread"/>`)
      parts.push(`<feGaussianBlur stdDeviation="${ds.blur}" in="spread" result="blur"/>`)
    } else {
      parts.push(`<feGaussianBlur stdDeviation="${ds.blur}" in="SourceAlpha" result="blur"/>`)
    }
    parts.push(`<feOffset dx="${ds.offsetX}" dy="${ds.offsetY}" in="blur" result="offsetBlur"/>`)
    parts.push(`<feFlood flood-color="${ds.color}" flood-opacity="1" result="color"/>`)
    parts.push(`<feComposite in="color" in2="offsetBlur" operator="in" result="shadow"/>`)
    parts.push(`<feMerge><feMergeNode in="shadow"/><feMergeNode in="SourceGraphic"/></feMerge>`)
    filterParts.push(parts.join(''))
  }

  // Blur
  if (effects.blur) {
    if (!filterId) filterId = nextFilterId()
    filterParts.push(`<feGaussianBlur stdDeviation="${effects.blur}"/>`)
  }

  if (filterId && filterParts.length > 0) {
    result.defs = `<filter id="${filterId}">${filterParts.join('')}</filter>`
    result.filterAttr = `filter="url(#${filterId})"`
  }

  // Transform
  if (effects.transform) {
    const parts: string[] = []
    if (effects.transform.rotate !== undefined) {
      parts.push(`rotate(${effects.transform.rotate})`)
    }
    if (effects.transform.scale !== undefined) {
      if (typeof effects.transform.scale === 'number') {
        parts.push(`scale(${effects.transform.scale})`)
      } else {
        parts.push(`scale(${effects.transform.scale.x},${effects.transform.scale.y})`)
      }
    }
    if (effects.transform.skewX !== undefined) {
      parts.push(`skewX(${effects.transform.skewX})`)
    }
    if (effects.transform.skewY !== undefined) {
      parts.push(`skewY(${effects.transform.skewY})`)
    }
    if (parts.length > 0) {
      result.transformAttr = `transform="${parts.join(' ')}"`
    }
  }

  // Blend mode
  if (effects.blendMode && effects.blendMode !== 'normal') {
    result.styleAttr = `style="mix-blend-mode:${effects.blendMode}"`
  }

  return result
}

function wrapWithEffects(innerSvg: string, effects: ElementEffects | undefined): string {
  if (!effects) return innerSvg
  const fx = buildEffectsSvg(effects)
  const hasWrapper = fx.defs || fx.filterAttr || fx.transformAttr || fx.styleAttr
  if (!hasWrapper) return innerSvg
  const attrs = [fx.filterAttr, fx.transformAttr, fx.styleAttr].filter(Boolean).join(' ')
  return `${fx.defs}<g ${attrs}>${innerSvg}</g>`
}

// --- Text rendering ---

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

  // Phase 2: textTransform
  let content = el.content
  if (style.textTransform === 'uppercase') content = content.toUpperCase()
  else if (style.textTransform === 'lowercase') content = content.toLowerCase()
  else if (style.textTransform === 'capitalize') content = content.replace(/\b\w/g, c => c.toUpperCase())

  const lines = wrapText(content, charsPerLine)
  const maxLines = style.maxLines ?? lines.length

  let anchorX = pos.x
  if (align === 'center') anchorX = pos.x + pos.width / 2
  else if (align === 'right') anchorX = pos.x + pos.width

  // Phase 2: text shadow filter
  let textShadowDefs = ''
  let textShadowFilterAttr = ''
  if (style.textShadow) {
    const tsId = nextFilterId()
    textShadowDefs = `<filter id="${tsId}"><feDropShadow dx="${style.textShadow.offsetX}" dy="${style.textShadow.offsetY}" stdDeviation="${style.textShadow.blur}" flood-color="${style.textShadow.color}" flood-opacity="1"/></filter>`
    textShadowFilterAttr = `filter="url(#${tsId})"`
  }

  // Phase 2: build extra attrs
  const extraAttrs: string[] = []
  if (style.fontStyle && style.fontStyle !== 'normal') {
    extraAttrs.push(`font-style="${style.fontStyle}"`)
  }
  if (style.letterSpacing !== undefined) {
    extraAttrs.push(`letter-spacing="${style.letterSpacing}"`)
  }
  if (style.textDecoration && style.textDecoration !== 'none') {
    extraAttrs.push(`text-decoration="${style.textDecoration}"`)
  }

  // Phase 2: text stroke attrs
  let strokeAttrs = ''
  if (style.textStroke) {
    strokeAttrs = ` stroke="${style.textStroke.color}" stroke-width="${style.textStroke.width}" paint-order="stroke"`
  }

  const extraStr = extraAttrs.length > 0 ? ' ' + extraAttrs.join(' ') : ''

  const elements: string[] = []
  for (let i = 0; i < Math.min(lines.length, maxLines); i++) {
    const ly = pos.y + i * size * lineHeight
    elements.push(
      `<text x="${anchorX}" y="${ly}" font-family="${escapeXml(family)}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${textAnchor}" opacity="${opacity}"${extraStr}${strokeAttrs} ${textShadowFilterAttr}>${escapeXml(lines[i]!)}</text>`
    )
  }

  const inner = textShadowDefs + elements.join('\n  ')
  return wrapWithEffects(inner, el.effects)
}

// --- Image rendering ---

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
    const inner = `${clip}<image href="${escapeXml(el.src)}" x="${pos.x}" y="${pos.y}" width="${pos.width}" height="${pos.height}" preserveAspectRatio="${preserveAspectRatio}" opacity="${opacity}" clip-path="url(#${clipId})"/>`
    return wrapWithEffects(inner, el.effects)
  }

  const inner = `<image href="${escapeXml(el.src)}" x="${pos.x}" y="${pos.y}" width="${pos.width}" height="${pos.height}" preserveAspectRatio="${preserveAspectRatio}" opacity="${opacity}"/>`
  return wrapWithEffects(inner, el.effects)
}

// --- Shape rendering ---

function renderShapeSvg(
  el: ShapeElement,
  parentWidth: number,
  parentHeight: number,
): string {
  const pos = resolvePosition(el.layout, parentWidth, parentHeight)
  const stroke = typeof el.stroke === 'string' ? el.stroke : 'none'
  const strokeWidth = el.strokeWidth ?? 0
  const opacity = el.opacity ?? 1

  // Resolve fill (string or gradient)
  let fillAttr: string
  let gradientDef = ''
  if (el.fill && typeof el.fill === 'object') {
    const gradId = nextFilterId()
    gradientDef = `<defs>${buildGradientDef(el.fill as GradientFill, gradId)}</defs>`
    fillAttr = `url(#${gradId})`
  } else {
    fillAttr = (el.fill as string) ?? 'none'
  }

  let svg = ''

  if (el.shape === 'circle') {
    const cx = pos.x + pos.width / 2
    const cy = pos.y + pos.height / 2
    const r = Math.min(pos.width, pos.height) / 2
    svg = `${gradientDef}<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fillAttr}" stroke="${stroke}" stroke-width="${strokeWidth}" opacity="${opacity}"/>`
  } else if (el.shape === 'ellipse') {
    const cx = pos.x + pos.width / 2
    const cy = pos.y + pos.height / 2
    const rx = pos.width / 2
    const ry = pos.height / 2
    svg = `${gradientDef}<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fillAttr}" stroke="${stroke}" stroke-width="${strokeWidth}" opacity="${opacity}"/>`
  } else if (el.shape === 'line') {
    svg = `<line x1="${pos.x}" y1="${pos.y}" x2="${pos.x + pos.width}" y2="${pos.y + pos.height}" stroke="${stroke || fillAttr}" stroke-width="${strokeWidth || 2}" opacity="${opacity}"/>`
  } else if (el.shape === 'polygon' || (el.shape as string) === 'polygon') {
    const numPoints = el.points ?? 6
    const cx = pos.x + pos.width / 2
    const cy = pos.y + pos.height / 2
    const outerR = Math.min(pos.width, pos.height) / 2
    const innerR = el.innerRadius !== undefined ? outerR * el.innerRadius : undefined
    const pts: string[] = []

    if (innerR !== undefined) {
      // Star polygon: alternate outer/inner radii
      for (let i = 0; i < numPoints; i++) {
        const outerAngle = (Math.PI * 2 * i) / numPoints - Math.PI / 2
        const innerAngle = outerAngle + Math.PI / numPoints
        pts.push(`${cx + outerR * Math.cos(outerAngle)},${cy + outerR * Math.sin(outerAngle)}`)
        pts.push(`${cx + innerR * Math.cos(innerAngle)},${cy + innerR * Math.sin(innerAngle)}`)
      }
    } else {
      // Regular polygon
      for (let i = 0; i < numPoints; i++) {
        const angle = (Math.PI * 2 * i) / numPoints - Math.PI / 2
        pts.push(`${cx + outerR * Math.cos(angle)},${cy + outerR * Math.sin(angle)}`)
      }
    }

    svg = `${gradientDef}<polygon points="${pts.join(' ')}" fill="${fillAttr}" stroke="${stroke}" stroke-width="${strokeWidth}" opacity="${opacity}"/>`
  } else if (el.shape === 'path' && el.path) {
    svg = `${gradientDef}<path d="${escapeXml(el.path)}" transform="translate(${pos.x},${pos.y})" fill="${fillAttr}" stroke="${stroke}" stroke-width="${strokeWidth}" opacity="${opacity}"/>`
  } else {
    // rect (default)
    const rx = el.borderRadius ?? 0
    svg = `${gradientDef}<rect x="${pos.x}" y="${pos.y}" width="${pos.width}" height="${pos.height}" rx="${rx}" fill="${fillAttr}" stroke="${stroke}" stroke-width="${strokeWidth}" opacity="${opacity}"/>`
  }

  return wrapWithEffects(svg, el.effects)
}

// --- Container rendering ---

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

  const inner = elements.join('\n  ')
  return wrapWithEffects(inner, el.effects)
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
    parts.push(`<defs>${buildGradientDef(bg.gradient, gradId)}</defs>`)
    parts.push(`<rect width="${width}" height="${height}" fill="url(#${gradId})"/>`)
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
  // Reset filter ID counter per frame
  filterIdCounter = 0

  const bgSvg = renderBackgroundSvg(background, width, height)
  const elementsSvg = elements.map(el => renderElementSvg(el, width, height)).join('\n  ')

  return `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
  ${bgSvg}
  ${elementsSvg}
</svg>`
}
