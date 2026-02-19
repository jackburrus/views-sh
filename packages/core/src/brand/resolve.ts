import type { BrandPack, ColorRoles, FontRoles } from './types.ts'

export type ResolvedBrand = {
  colors: ColorRoles
  fonts: FontRoles
  logo?: { path: string; width?: number; height?: number }
}

/** Resolve visual identity from a BrandPack into a flat structure */
export function resolveBrand(brand: BrandPack): ResolvedBrand {
  return {
    colors: brand.visual.colors,
    fonts: brand.visual.fonts,
    logo: brand.visual.logo,
  }
}

const TOKEN_MAP: Record<string, keyof ColorRoles | keyof FontRoles> = {
  '@primary': 'primary',
  '@secondary': 'secondary',
  '@accent': 'accent',
  '@background': 'background',
  '@text': 'text',
  '@textSecondary': 'textSecondary',
  '@heading': 'heading',
  '@body': 'body',
  '@caption': 'caption',
}

/** Resolve a brand token like "@primary" or "@heading" to its concrete value */
export function resolveToken(token: string, brand: BrandPack): string | undefined {
  const role = TOKEN_MAP[token]
  if (!role) return undefined

  // Check colors first
  const colorVal = (brand.visual.colors as Record<string, string | undefined>)[role]
  if (colorVal) return colorVal

  // Then fonts
  const fontVal = (brand.visual.fonts as Record<string, string | undefined>)[role]
  if (fontVal) return fontVal

  return undefined
}

/** Check if a string is a brand token */
export function isBrandToken(value: string): boolean {
  return value.startsWith('@') && TOKEN_MAP[value] !== undefined
}

/** Resolve all brand tokens in a string, returning the resolved value or the original */
export function resolveTokenOrValue(value: string, brand: BrandPack): string {
  if (!isBrandToken(value)) return value
  return resolveToken(value, brand) ?? value
}
