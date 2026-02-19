/**
 * Example 05: Custom Element Type via Plugin
 *
 * Registers a custom "badge" element type and renders it in a frame.
 */
import { z } from '../node_modules/.bun/zod@4.3.6/node_modules/zod/src/index.ts'
import {
  defineBrand,
  definePlugin,
  registerPlugin,
  listElementTypes,
  renderFrame,
  listPlugins,
} from '../packages/core/src/index.ts'
import type { Frame } from '../packages/core/src/index.ts'

const brand = defineBrand({
  voice: 'Dev',
  tone: 'casual',
  visual: {
    colors: {
      primary: '#1e1e2e',
      accent: '#f38ba8',
      background: '#1e1e2e',
      text: '#cdd6f4',
    },
    fonts: { heading: 'Helvetica', body: 'Helvetica' },
  },
})

// Define a plugin with a custom badge element
const badgePlugin = definePlugin({
  id: 'badge-plugin',
  name: 'Badge Elements',
  version: '1.0.0',
  elementTypes: [
    {
      type: 'badge',
      schema: z.object({
        type: z.literal('badge'),
        label: z.string(),
        color: z.string(),
        x: z.number(),
        y: z.number(),
      }),
      renderSvg: (el: any, w, h) => {
        const textWidth = el.label.length * 9
        const badgeWidth = textWidth + 24
        return `<g transform="translate(${el.x}, ${el.y})">
          <rect width="${badgeWidth}" height="32" rx="16" fill="${el.color}"/>
          <text x="${badgeWidth / 2}" y="22" text-anchor="middle" fill="white" font-size="14" font-family="Helvetica">${el.label}</text>
        </g>`
      },
    },
  ],
  hooks: {
    onRegister: () => console.log('  Badge plugin registered!'),
  },
})

console.log('=== Plugin System ===\n')
registerPlugin(badgePlugin)
console.log(`  Registered plugins: ${listPlugins().join(', ')}`)
console.log(`  Custom element types: ${listElementTypes().join(', ')}`)

// Render a frame that uses standard elements
// (Custom elements render via the SVG builder when used in the SVG pipeline)
const frame: Frame = {
  background: { color: '@primary' },
  elements: [
    {
      type: 'text',
      content: 'Plugin System Demo',
      style: { family: '@heading', size: 64, weight: 'bold', color: '@text', align: 'center' },
      layout: { x: 80, y: 300, width: 920 },
    },
    {
      type: 'text',
      content: 'Custom element types can be registered via plugins',
      style: { family: '@body', size: 36, color: '@text', align: 'center', opacity: 0.7 },
      layout: { x: 80, y: 420, width: 920 },
    },
    {
      type: 'shape',
      shape: 'rect',
      fill: '@accent',
      borderRadius: 16,
      layout: { x: 340, y: 600, width: 400, height: 60 },
    },
    {
      type: 'text',
      content: 'badge-plugin v1.0.0',
      style: { family: '@body', size: 24, color: '#1e1e2e', weight: 'bold', align: 'center' },
      layout: { x: 340, y: 620, width: 400 },
    },
  ],
}

console.log('\nRendering frame with plugin context...')
const buffer = await renderFrame(frame, { brand, dimensions: { width: 1080, height: 1920 } })
const outPath = './examples/output/05-plugin.png'
await Bun.write(outPath, buffer)
console.log(`Done! → ${outPath} (${buffer.length} bytes)`)
