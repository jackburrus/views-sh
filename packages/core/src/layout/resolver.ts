import type { LayoutElement, Frame, TextElement, ShapeElement, ImageElement, ContainerElement } from './types.ts'
import type { BrandPack } from '../brand/types.ts'
import { resolveTokenOrValue } from '../brand/resolve.ts'

/** Resolve all brand tokens in a frame's elements */
export function resolveFrame(frame: Frame, brand: BrandPack, defaultDimensions: { width: number; height: number }): Frame {
  return {
    ...frame,
    width: frame.width ?? defaultDimensions.width,
    height: frame.height ?? defaultDimensions.height,
    background: frame.background ? {
      ...frame.background,
      color: frame.background.color ? resolveTokenOrValue(frame.background.color, brand) : undefined,
      gradient: frame.background.gradient ? {
        ...frame.background.gradient,
        stops: frame.background.gradient.stops.map(s => ({
          ...s,
          color: resolveTokenOrValue(s.color, brand),
        })),
      } : undefined,
    } : undefined,
    elements: frame.elements.map(el => resolveElement(el, brand)),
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

function resolveTextElement(el: TextElement, brand: BrandPack): TextElement {
  if (!el.style) return el
  return {
    ...el,
    style: {
      ...el.style,
      color: el.style.color ? resolveTokenOrValue(el.style.color, brand) : undefined,
      family: el.style.family ? resolveTokenOrValue(el.style.family, brand) : undefined,
    },
  }
}

function resolveImageElement(el: ImageElement, _brand: BrandPack): ImageElement {
  return el
}

function resolveShapeElement(el: ShapeElement, brand: BrandPack): ShapeElement {
  return {
    ...el,
    fill: el.fill ? resolveTokenOrValue(el.fill, brand) : undefined,
    stroke: el.stroke ? resolveTokenOrValue(el.stroke, brand) : undefined,
  }
}

function resolveContainerElement(el: ContainerElement, brand: BrandPack): ContainerElement {
  return {
    ...el,
    elements: el.elements.map(child => resolveElement(child, brand)),
  }
}
