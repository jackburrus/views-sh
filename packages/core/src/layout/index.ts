// Types
export type {
  Position, LayoutConstraints, TextStyle,
  TextElement, ImageElement, ShapeElement, ContainerElement, LayoutElement,
  Background, Frame, ContentSpec,
} from './types.ts'

// Schemas
export {
  textElementSchema, imageElementSchema, shapeElementSchema,
  layoutElementSchema, frameSchema, contentSpecSchema,
} from './schemas.ts'

// SVG builder
export { escapeXml, wrapText, renderElementSvg, renderBackgroundSvg, buildFrameSvg } from './svg.ts'

// Resolver
export { resolveFrame } from './resolver.ts'

// Renderer
export { renderFrame, renderFrames } from './renderer.ts'
export type { RenderFrameOptions } from './renderer.ts'

// Element registry
export { registerElementType, getElementType, listElementTypes, renderCustomElementSvg } from './elementRegistry.ts'
export type { CustomElementType } from './elementRegistry.ts'
