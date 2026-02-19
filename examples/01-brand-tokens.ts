/**
 * Example 01: Brand System & Token Resolution
 *
 * Shows how to define a brand and resolve tokens like @primary, @heading
 */
import { defineBrand, resolveBrand, resolveToken, isBrandToken, resolveTokenOrValue } from '../packages/core/src/index.ts'

const brand = defineBrand({
  voice: 'Casual and direct, like talking to a friend who codes',
  tone: 'confident',
  taboo: ['synergy', 'leverage'],
  formatting: { emojis: false },
  cta: { style: 'question' },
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
    logo: { path: './logo.png', width: 200, height: 50 },
  },
})

console.log('=== Brand Token Resolution ===\n')

// Resolve individual tokens
const tokens = ['@primary', '@secondary', '@accent', '@background', '@text', '@textSecondary', '@heading', '@body', '@caption']
for (const token of tokens) {
  console.log(`  ${token.padEnd(18)} → ${resolveToken(token, brand)}`)
}

console.log('\n=== Token Detection ===\n')
const values = ['@primary', '@heading', '#ff0000', 'Arial', '@unknown']
for (const v of values) {
  console.log(`  isBrandToken("${v}")`.padEnd(35) + `→ ${isBrandToken(v)}`)
}

console.log('\n=== resolveTokenOrValue (pass-through) ===\n')
const mixed = ['@primary', '#ff0000', '@heading', 'Arial']
for (const v of mixed) {
  console.log(`  resolveTokenOrValue("${v}")`.padEnd(40) + `→ ${resolveTokenOrValue(v, brand)}`)
}

console.log('\n=== Full Brand Resolution ===\n')
const resolved = resolveBrand(brand)
console.log('  Colors:', resolved.colors)
console.log('  Fonts:', resolved.fonts)
console.log('  Logo:', resolved.logo)
