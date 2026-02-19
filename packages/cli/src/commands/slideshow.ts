import { defineCommand } from 'citty'
import * as p from '@clack/prompts'
import { loadConfig } from '../utils/config.ts'

export const slideshowCommand = defineCommand({
  meta: {
    name: 'slideshow',
    description: 'Generate a slideshow (action mode)',
  },
  args: {
    topic: {
      type: 'positional',
      description: 'Topic for the slideshow',
      required: false,
    },
    platform: {
      type: 'string',
      description: 'Platform (default: from config)',
    },
    style: {
      type: 'string',
      description: 'Slideshow style (e.g. educational, devlog, listicle)',
      default: 'educational',
    },
    slides: {
      type: 'string',
      description: 'Number of slides',
      default: '8',
    },
    json: {
      type: 'boolean',
      description: 'Output JSON to stdout',
      default: false,
    },
  },
  async run({ args }) {
    const { createViews, slideshowActions } = await import('views')
    const config = await loadConfig()
    if (!config) {
      if (!args.json) p.log.error('No views.config.ts found. Run: views init')
      else console.error(JSON.stringify({ error: 'No views.config.ts found' }))
      process.exit(1)
    }

    // Read topic from arg or stdin
    let topic = args.topic
    if (!topic) {
      // Try reading from stdin
      const stdinFile = Bun.file('/dev/stdin')
      if (!process.stdin.isTTY) {
        const stdinText = await stdinFile.text()
        if (stdinText.trim()) {
          // Could be piped JSON or plain text
          try {
            const parsed = JSON.parse(stdinText)
            topic = parsed.topic ?? stdinText.trim()
          } catch {
            topic = stdinText.trim()
          }
        }
      }
    }

    if (!topic) {
      if (!args.json) {
        p.log.error('Topic is required. Usage: views slideshow "your topic"')
      } else {
        console.error(JSON.stringify({ error: 'Topic is required' }))
      }
      process.exit(1)
    }

    const agent = createViews(config).extend(slideshowActions)

    if (!args.json) {
      const s = p.spinner()
      s.start(`Generating slideshow: "${topic}"`)

      try {
        const result = await agent.generateSlideshow({
          topic,
          style: args.style,
          slideCount: parseInt(args.slides, 10),
        })
        s.stop('Slideshow generated')

        p.log.info(`Hook: ${result.hookText}`)
        p.log.info(`Slides: ${result.slides.length}`)
        for (let i = 0; i < result.slides.length; i++) {
          const slide = result.slides[i]!
          p.log.info(`  ${i + 1}. ${slide.heading ?? '(no heading)'}`)
          p.log.info(`     ${slide.body.slice(0, 80)}${slide.body.length > 80 ? '...' : ''}`)
        }
        if (result.caption) p.log.info(`Caption: ${result.caption.slice(0, 100)}...`)
        if (result.hashtags?.length) p.log.info(`Tags: ${result.hashtags.map(t => '#' + t).join(' ')}`)

        p.outro('Pipe to `views caption` or `views render` for next steps')
      } catch (error) {
        s.stop('Generation failed')
        p.log.error(error instanceof Error ? error.message : String(error))
        process.exit(1)
      }
    } else {
      const result = await agent.generateSlideshow({
        topic,
        style: args.style,
        slideCount: parseInt(args.slides, 10),
      })
      console.log(JSON.stringify(result, null, 2))
    }
  },
})
