import { defineCommand } from 'citty'
import * as p from '@clack/prompts'
import { loadConfig } from '../utils/config.ts'

export const analyzeCommand = defineCommand({
  meta: {
    name: 'analyze',
    description: 'Analyze an image to extract a template',
  },
  args: {
    image: {
      type: 'positional',
      description: 'Path to image file or URL',
      required: true,
    },
    platform: {
      type: 'string',
      description: 'Target platform',
    },
    hint: {
      type: 'string',
      description: 'Hint about the image content',
    },
    json: {
      type: 'boolean',
      description: 'Output JSON to stdout',
      default: false,
    },
  },
  async run({ args }) {
    const config = await loadConfig()
    if (!config) {
      if (!args.json) p.log.error('No views.config.ts found. Run: views init')
      else console.error(JSON.stringify({ error: 'No views.config.ts found' }))
      process.exit(1)
    }

    const { createViews, imageTemplateActions, registerTemplate } = await import('views')

    const client = createViews(config).extend(imageTemplateActions)

    if (!args.json) {
      const s = p.spinner()
      s.start(`Analyzing image: ${args.image}`)

      try {
        const result = await client.analyzeImage({
          image: args.image,
          platform: args.platform,
          hint: args.hint,
        })
        s.stop('Analysis complete')

        p.log.info(`Confidence: ${(result.confidence * 100).toFixed(0)}%`)
        p.log.info(`Colors:`)
        p.log.info(`  Primary: ${result.colors.primary}`)
        p.log.info(`  Background: ${result.colors.background}`)
        p.log.info(`  Text: ${result.colors.text}`)
        if (result.colors.accent) p.log.info(`  Accent: ${result.colors.accent}`)

        p.log.info(`Fonts:`)
        p.log.info(`  Heading: ${result.fonts.heading}`)
        p.log.info(`  Body: ${result.fonts.body}`)

        p.log.info(`Zones: ${result.zones.length}`)
        for (const zone of result.zones) {
          p.log.info(`  ${zone.name} (${zone.type}): "${zone.content.slice(0, 50)}"`)
        }

        p.log.info(`Template ID: ${result.template.id}`)
        p.log.info(`Slots: ${result.template.slots.map(s => s.name).join(', ')}`)

        // Register the template
        registerTemplate(result.template)
        p.log.success(`Template registered as "${result.template.id}"`)

        p.outro('Use this template with: views create --template ' + result.template.id)
      } catch (error) {
        s.stop('Analysis failed')
        p.log.error(error instanceof Error ? error.message : String(error))
        process.exit(1)
      }
    } else {
      const result = await client.analyzeImage({
        image: args.image,
        platform: args.platform,
        hint: args.hint,
      })
      console.log(JSON.stringify({
        template: {
          id: result.template.id,
          name: result.template.name,
          platform: result.template.platform,
          slots: result.template.slots,
          dimensions: result.template.dimensions,
        },
        colors: result.colors,
        fonts: result.fonts,
        zones: result.zones,
        confidence: result.confidence,
      }, null, 2))
    }
  },
})
