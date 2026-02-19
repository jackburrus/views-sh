/**
 * Example 03: Render a Carousel with a Template
 *
 * Uses the built-in tiktok-basic template to render a 5-slide carousel.
 */
import { defineBrand, renderTemplateToFiles, basicTemplate } from '../packages/core/src/index.ts'

const brand = defineBrand({
  voice: 'Educational',
  tone: 'friendly',
  visual: {
    colors: {
      primary: '#1a1a2e',
      secondary: '#16213e',
      accent: '#e94560',
      background: '#0f3460',
      text: '#ffffff',
      textSecondary: '#cccccc',
    },
    fonts: { heading: 'Helvetica', body: 'Helvetica' },
  },
})

const slides = [
  { heading: 'Why Bun?', body: 'Bun is an all-in-one JavaScript runtime built for speed.', footnote: 'Slide 1' },
  { heading: 'Speed', body: 'Bun starts 4x faster than Node.js and installs packages 25x faster than npm.', footnote: '' },
  { heading: 'Built-in Tools', body: 'Test runner, bundler, package manager, and TypeScript support — zero config.', footnote: '' },
  { heading: 'Node Compatible', body: 'Drop-in replacement for Node.js. Most npm packages just work.', footnote: '' },
  { heading: 'Try It Today', body: 'curl -fsSL https://bun.sh/install | bash', footnote: 'Follow for more tips!' },
]

console.log(`Rendering ${slides.length} slides with template: ${basicTemplate.name}`)
console.log(`  Platform: ${basicTemplate.platform}`)
console.log(`  Dimensions: ${basicTemplate.dimensions.width}x${basicTemplate.dimensions.height}`)
console.log(`  Slots: ${basicTemplate.slots.map(s => s.name).join(', ')}`)
console.log()

const paths = await renderTemplateToFiles({
  template: basicTemplate,
  brand,
  slotValues: slides,
  outputDir: './examples/output/03-carousel',
})

for (const p of paths) {
  console.log(`  ${p}`)
}
console.log(`\nDone! ${paths.length} frames rendered.`)
