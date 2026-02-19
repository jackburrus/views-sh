/**
 * Example 02: Render a Frame to PNG
 *
 * Builds a Frame from scratch with text + shapes and renders it to a PNG file.
 */
import { defineBrand, renderFrame } from '../packages/core/src/index.ts'
import type { Frame } from '../packages/core/src/index.ts'

const brand = defineBrand({
  voice: 'Technical',
  tone: 'confident',
  visual: {
    colors: {
      primary: '#0d1117',
      secondary: '#161b22',
      accent: '#58a6ff',
      background: '#0d1117',
      text: '#f0f6fc',
      textSecondary: '#8b949e',
    },
    fonts: { heading: 'Helvetica', body: 'Helvetica' },
  },
})

const frame: Frame = {
  background: {
    gradient: {
      type: 'linear',
      angle: 135,
      stops: [
        { offset: 0, color: '@primary' },
        { offset: 0.5, color: '@secondary' },
        { offset: 1, color: '#1a1a3e' },
      ],
    },
  },
  elements: [
    // Accent bar at top
    {
      type: 'shape',
      shape: 'rect',
      fill: '@accent',
      layout: { x: 0, y: 0, width: 1080, height: 6 },
    },
    // Heading
    {
      type: 'text',
      content: '5 TypeScript Tips',
      style: { family: '@heading', size: 72, weight: 'bold', color: '@text', align: 'center' },
      layout: { x: 80, y: 300, width: 920 },
    },
    // Subtitle
    {
      type: 'text',
      content: 'Every Developer Should Know',
      style: { family: '@body', size: 42, color: '@textSecondary', align: 'center', opacity: 0.8 },
      layout: { x: 80, y: 420, width: 920 },
    },
    // Divider line
    {
      type: 'shape',
      shape: 'rect',
      fill: '@accent',
      opacity: 0.5,
      layout: { x: 400, y: 520, width: 280, height: 3 },
    },
    // Body text
    {
      type: 'text',
      content: 'Swipe to learn patterns that will level up your TypeScript game',
      style: { family: '@body', size: 36, color: '@text', align: 'center', opacity: 0.7 },
      layout: { x: 120, y: 580, width: 840 },
    },
    // Bottom accent circle
    {
      type: 'shape',
      shape: 'circle',
      fill: '@accent',
      opacity: 0.15,
      layout: { x: 440, y: 1600, width: 200, height: 200 },
    },
    // Page indicator
    {
      type: 'text',
      content: '1/8',
      style: { family: '@body', size: 24, color: '@text', align: 'right', opacity: 0.3 },
      layout: { x: 880, y: 1860, width: 120 },
    },
  ],
}

console.log('Rendering frame to PNG...')
const buffer = await renderFrame(frame, {
  brand,
  dimensions: { width: 1080, height: 1920 },
})

const outPath = './examples/output/02-frame.png'
await Bun.write(outPath, buffer)
console.log(`Done! ${buffer.length} bytes → ${outPath}`)
