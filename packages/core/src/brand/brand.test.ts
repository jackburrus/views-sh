import { test, expect } from 'bun:test'
import { defineBrand } from './defineBrand.ts'
import { resolveBrand, resolveToken, isBrandToken, resolveTokenOrValue } from './resolve.ts'
import type { BrandPack } from './types.ts'

const testBrand: BrandPack = defineBrand({
  voice: 'Casual and direct',
  tone: 'confident',
  visual: {
    colors: {
      primary: '#1a1a2e',
      secondary: '#16213e',
      accent: '#e94560',
      background: '#0f3460',
      text: '#ffffff',
      textSecondary: '#cccccc',
    },
    fonts: {
      heading: 'Inter',
      body: 'JetBrains Mono',
      caption: 'Roboto',
    },
    logo: { path: '/logo.png', width: 200, height: 50 },
  },
})

test('defineBrand returns the brand unchanged', () => {
  expect(testBrand.voice).toBe('Casual and direct')
  expect(testBrand.visual.colors.primary).toBe('#1a1a2e')
})

test('resolveBrand extracts visual properties', () => {
  const resolved = resolveBrand(testBrand)
  expect(resolved.colors.primary).toBe('#1a1a2e')
  expect(resolved.fonts.heading).toBe('Inter')
  expect(resolved.logo?.path).toBe('/logo.png')
})

test('resolveToken resolves color tokens', () => {
  expect(resolveToken('@primary', testBrand)).toBe('#1a1a2e')
  expect(resolveToken('@secondary', testBrand)).toBe('#16213e')
  expect(resolveToken('@accent', testBrand)).toBe('#e94560')
  expect(resolveToken('@background', testBrand)).toBe('#0f3460')
  expect(resolveToken('@text', testBrand)).toBe('#ffffff')
  expect(resolveToken('@textSecondary', testBrand)).toBe('#cccccc')
})

test('resolveToken resolves font tokens', () => {
  expect(resolveToken('@heading', testBrand)).toBe('Inter')
  expect(resolveToken('@body', testBrand)).toBe('JetBrains Mono')
  expect(resolveToken('@caption', testBrand)).toBe('Roboto')
})

test('resolveToken returns undefined for unknown tokens', () => {
  expect(resolveToken('@unknown', testBrand)).toBeUndefined()
  expect(resolveToken('notAToken', testBrand)).toBeUndefined()
})

test('isBrandToken identifies valid tokens', () => {
  expect(isBrandToken('@primary')).toBe(true)
  expect(isBrandToken('@heading')).toBe(true)
  expect(isBrandToken('@unknown')).toBe(false)
  expect(isBrandToken('#ff0000')).toBe(false)
  expect(isBrandToken('Inter')).toBe(false)
})

test('resolveTokenOrValue resolves tokens', () => {
  expect(resolveTokenOrValue('@primary', testBrand)).toBe('#1a1a2e')
  expect(resolveTokenOrValue('@heading', testBrand)).toBe('Inter')
})

test('resolveTokenOrValue passes through non-tokens', () => {
  expect(resolveTokenOrValue('#ff0000', testBrand)).toBe('#ff0000')
  expect(resolveTokenOrValue('Arial', testBrand)).toBe('Arial')
})
