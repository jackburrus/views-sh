import { defineCommand } from 'citty'
import * as p from '@clack/prompts'
import { loadConfig } from '../utils/config.ts'

export const captionCommand = defineCommand({
  meta: {
    name: 'caption',
    description: 'Generate a caption (action mode)',
  },
  args: {
    topic: {
      type: 'positional',
      description: 'Topic for the caption',
      required: false,
    },
    json: {
      type: 'boolean',
      description: 'Output JSON to stdout',
      default: false,
    },
  },
  async run({ args }) {
    const { createViews, captionActions } = await import('views')
    const config = await loadConfig()
    if (!config) {
      if (!args.json) p.log.error('No views.config.ts found. Run: views init')
      else console.error(JSON.stringify({ error: 'No views.config.ts found' }))
      process.exit(1)
    }

    // Read from stdin or args
    let topic = args.topic
    let slides: Array<{ heading?: string; body: string }> | undefined
    let hookText: string | undefined

    if (!process.stdin.isTTY) {
      const stdinText = await Bun.file('/dev/stdin').text()
      if (stdinText.trim()) {
        try {
          const parsed = JSON.parse(stdinText)
          // If piped from slideshow, extract slides and hook
          if (parsed.slides) {
            slides = parsed.slides
            hookText = parsed.hookText
            topic = topic ?? parsed.topic ?? 'slideshow content'
          } else if (parsed.topic) {
            topic = parsed.topic
          } else {
            topic = topic ?? stdinText.trim()
          }
        } catch {
          topic = topic ?? stdinText.trim()
        }
      }
    }

    if (!topic) {
      if (!args.json) {
        p.log.error('Topic is required. Usage: views caption "your topic" or pipe from views slideshow --json')
      } else {
        console.error(JSON.stringify({ error: 'Topic is required' }))
      }
      process.exit(1)
    }

    const agent = createViews(config).extend(captionActions)

    if (!args.json) {
      const s = p.spinner()
      s.start(`Generating caption${slides ? ` for ${slides.length} slides` : ''}`)

      try {
        const result = await agent.generateCaption({ topic, slides, hookText })
        s.stop('Caption generated')

        console.log('')
        console.log(result.caption)
        console.log('')
        if (result.hashtags.length) {
          p.log.info(`Tags: ${result.hashtags.map(t => '#' + t).join(' ')}`)
        }
        p.outro('')
      } catch (error) {
        s.stop('Generation failed')
        p.log.error(error instanceof Error ? error.message : String(error))
        process.exit(1)
      }
    } else {
      const result = await agent.generateCaption({ topic, slides, hookText })
      console.log(JSON.stringify(result, null, 2))
    }
  },
})
