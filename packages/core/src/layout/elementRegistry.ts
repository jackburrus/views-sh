import type { z } from 'zod'

export type CustomElementType = {
  type: string
  schema: z.ZodType
  renderSvg: (element: unknown, parentWidth: number, parentHeight: number) => string
}

const customElements = new Map<string, CustomElementType>()

/** Register a custom element type (from plugins) */
export function registerElementType(elementType: CustomElementType): void {
  customElements.set(elementType.type, elementType)
}

/** Get a registered custom element type */
export function getElementType(type: string): CustomElementType | undefined {
  return customElements.get(type)
}

/** List all registered custom element type names */
export function listElementTypes(): string[] {
  return Array.from(customElements.keys())
}

/** Render a custom element type to SVG (returns empty string if unknown) */
export function renderCustomElementSvg(
  element: { type: string; [key: string]: unknown },
  parentWidth: number,
  parentHeight: number,
): string {
  const registration = customElements.get(element.type)
  if (!registration) return ''
  return registration.renderSvg(element, parentWidth, parentHeight)
}
