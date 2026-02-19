/**
 * Example 04: Render Every Built-in Template
 *
 * Renders one sample frame from each of the 7 built-in templates.
 */
import {
  defineBrand,
  renderFrame,
  basicTemplate,
  devlogTemplate,
  linkedinCarouselTemplate,
  instagramCarouselTemplate,
  instagramStoryTemplate,
  youtubeThumbnailTemplate,
  twitterCardTemplate,
} from '../packages/core/src/index.ts'

const brand = defineBrand({
  voice: 'Professional',
  tone: 'authoritative',
  visual: {
    colors: {
      primary: '#0a192f',
      secondary: '#112240',
      accent: '#64ffda',
      background: '#0a192f',
      text: '#ccd6f6',
      textSecondary: '#8892b0',
    },
    fonts: { heading: 'Helvetica', body: 'Helvetica', caption: 'Helvetica' },
  },
})

const templates = [
  basicTemplate,
  devlogTemplate,
  linkedinCarouselTemplate,
  instagramCarouselTemplate,
  instagramStoryTemplate,
  youtubeThumbnailTemplate,
  twitterCardTemplate,
]

const slotValues = {
  heading: 'Sample Heading',
  body: 'This is sample body text to demonstrate the template layout and positioning.',
  footnote: 'views.sh',
  title: 'Sample Title',
  subtitle: 'A subtitle for context',
  description: 'This is sample body text to demonstrate the template layout.',
}

console.log(`Rendering ${templates.length} templates...\n`)

for (const tmpl of templates) {
  const frame = tmpl.baseFrame({ slotValues, index: 0, total: 3 })
  const buffer = await renderFrame(frame, { brand, dimensions: tmpl.dimensions })

  const outPath = `./examples/output/04-templates/${tmpl.id}.png`
  await Bun.write(outPath, buffer)
  console.log(`  ${tmpl.id.padEnd(25)} ${tmpl.dimensions.width}x${tmpl.dimensions.height}  → ${outPath}  (${buffer.length} bytes)`)
}

console.log('\nDone!')
