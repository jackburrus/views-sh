import type { LayoutElement, Frame, TextElement, ShapeElement, ImageElement, ContainerElement, ElementEffects, GradientFill, Background } from './types.ts'
import type { BrandPack } from '../brand/types.ts'
import { resolveTokenOrValue } from '../brand/resolve.ts'

/** Resolve all brand tokens in a frame's elements */
export function resolveFrame(frame: Frame, brand: BrandPack, defaultDimensions: { width: number; height: number }): Frame {
  return {
    ...frame,
    width: frame.width ?? defaultDimensions.width,
    height: frame.height ?? defaultDimensions.height,
    background: frame.background ? resolveBackground(frame.background, brand) : undefined,
    elements: frame.elements.map(el => resolveElement(el, brand)),
  }
}

function resolveBackground(bg: Background, brand: BrandPack): Background {
  return {
    ...bg,
    color: bg.color ? resolveTokenOrValue(bg.color, brand) : undefined,
    gradient: bg.gradient ? {
      ...bg.gradient,
      stops: bg.gradient.stops.map(s => ({
        ...s,
        color: resolveTokenOrValue(s.color, brand),
      })),
    } : undefined,
    overlay: bg.overlay ? {
      ...bg.overlay,
      color: resolveTokenOrValue(bg.overlay.color, brand),
    } : undefined,
  }
}

function resolveElement(el: LayoutElement, brand: BrandPack): LayoutElement {
  switch (el.type) {
    case 'text': return resolveTextElement(el, brand)
    case 'image': return resolveImageElement(el, brand)
    case 'shape': return resolveShapeElement(el, brand)
    case 'container': return resolveContainerElement(el, brand)
  }
}

function resolveEffects(effects: ElementEffects | undefined, brand: BrandPack): ElementEffects | undefined {
  if (!effects) return undefined
  return {
    ...effects,
    dropShadow: effects.dropShadow ? {
      ...effects.dropShadow,
      color: resolveTokenOrValue(effects.dropShadow.color, brand),
    } : undefined,
  }
}

function resolveGradientFill(fill: string | GradientFill | undefined, brand: BrandPack): string | GradientFill | undefined {
  if (!fill) return undefined
  if (typeof fill === 'string') return resolveTokenOrValue(fill, brand)
  return {
    ...fill,
    stops: fill.stops.map(s => ({
      ...s,
      color: resolveTokenOrValue(s.color, brand),
    })),
  }
}

function resolveTextElement(el: TextElement, brand: BrandPack): TextElement {
  const resolved: TextElement = { ...el }

  if (el.style) {
    resolved.style = {
      ...el.style,
      color: el.style.color ? resolveTokenOrValue(el.style.color, brand) : undefined,
      family: el.style.family ? resolveTokenOrValue(el.style.family, brand) : undefined,
      textShadow: el.style.textShadow ? {
        ...el.style.textShadow,
        color: resolveTokenOrValue(el.style.textShadow.color, brand),
      } : undefined,
      textStroke: el.style.textStroke ? {
        ...el.style.textStroke,
        color: resolveTokenOrValue(el.style.textStroke.color, brand),
      } : undefined,
    }
  }

  resolved.effects = resolveEffects(el.effects, brand)
  return resolved
}

function resolveImageElement(el: ImageElement, brand: BrandPack): ImageElement {
  return {
    ...el,
    tint: el.tint ? resolveTokenOrValue(el.tint, brand) : undefined,
    effects: resolveEffects(el.effects, brand),
  }
}

function resolveShapeElement(el: ShapeElement, brand: BrandPack): ShapeElement {
  return {
    ...el,
    fill: resolveGradientFill(el.fill, brand),
    stroke: el.stroke ? resolveTokenOrValue(el.stroke, brand) : undefined,
    effects: resolveEffects(el.effects, brand),
  }
}

function resolveContainerElement(el: ContainerElement, brand: BrandPack): ContainerElement {
  return {
    ...el,
    elements: el.elements.map(child => resolveElement(child, brand)),
    effects: resolveEffects(el.effects, brand),
  }
}
