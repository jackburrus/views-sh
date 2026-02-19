import { defineCommand } from 'citty'
import * as p from '@clack/prompts'
import { loadConfig } from '../utils/config.ts'

export const createCommand = defineCommand({
  meta: {
    name: 'create',
    description: 'Create content interactively with template selection',
  },
  args: {
    topic: {
      type: 'positional',
      description: 'Topic for content',
      required: false,
    },
    platform: {
      type: 'string',
      description: 'Filter templates by platform',
    },
    template: {
      type: 'string',
      description: 'Template ID to use',
    },
    type: {
      type: 'string',
      description: 'Content type (carousel, story, thumbnail)',
      default: 'carousel',
    },
    style: {
      type: 'string',
      description: 'Content style (educational, devlog, listicle)',
      default: 'educational',
    },
    frames: {
      type: 'string',
      description: 'Number of frames',
      default: '8',
    },
    output: {
      type: 'string',
      description: 'Output directory',
      default: './output',
    },
    'dry-run': {
      type: 'boolean',
      description: 'Show content spec without rendering',
      default: false,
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

    const {
      createViews, contentActions, renderActions,
      findTemplates, listTemplates,
    } = await import('views')

    // Interactive template selection if not specified
    let templateId = args.template
    if (!templateId && !args.json && process.stdin.isTTY) {
      const available = findTemplates({
        platform: args.platform ?? config.platform.id,
      })

      if (available.length > 0) {
        const selected = await p.select({
          message: 'Select a template:',
          options: [
            { value: '__none__', label: 'No template (AI-positioned layout)' },
            ...available.map(t => ({
              value: t.id,
              label: `${t.name} (${t.platform})`,
              hint: t.description,
            })),
          ],
        })
        if (p.isCancel(selected)) {
          p.cancel('Cancelled.')
          process.exit(0)
        }
        if (selected !== '__none__') {
          templateId = selected as string
        }
      }
    }

    // Get topic
    let topic = args.topic
    if (!topic && !args.json && process.stdin.isTTY) {
      const input = await p.text({
        message: 'What should the content be about?',
        placeholder: 'e.g. 5 tips for better TypeScript code',
      })
      if (p.isCancel(input)) {
        p.cancel('Cancelled.')
        process.exit(0)
      }
      topic = input
    }

    if (!topic) {
      // Try stdin
      if (!process.stdin.isTTY) {
        const stdinText = await Bun.file('/dev/stdin').text()
        topic = stdinText.trim()
      }
    }

    if (!topic) {
      if (!args.json) p.log.error('Topic is required.')
      else console.error(JSON.stringify({ error: 'Topic is required' }))
      process.exit(1)
      return
    }

    const client = createViews(config)
      .extend(contentActions)
      .extend(renderActions)

    if (!args.json) {
      const s = p.spinner()
      s.start(`Generating content: "${topic}"`)

      try {
        const content = await client.generateContent({
          topic,
          type: args.type,
          style: args.style,
          frameCount: parseInt(args.frames, 10),
          template: templateId,
        })
        s.stop(`Generated ${content.frames.length} frames`)

        if (args['dry-run']) {
          p.log.info(`Type: ${content.type}`)
          p.log.info(`Frames: ${content.frames.length}`)
          for (let i = 0; i < content.frames.length; i++) {
            const frame = content.frames[i]!
            const textEls = frame.elements.filter(e => e.type === 'text')
            const firstText = textEls[0]
            p.log.info(`  Frame ${i + 1}: ${firstText && 'content' in firstText ? (firstText as any).content.slice(0, 60) : '(no text)'}...`)
          }
          if (content.caption) p.log.info(`Caption: ${content.caption.slice(0, 100)}...`)
          if (content.hashtags?.length) p.log.info(`Tags: ${content.hashtags.map(t => '#' + t).join(' ')}`)
          p.outro('Dry run complete. Use without --dry-run to render.')
          return
        }

        // Render frames
        const s2 = p.spinner()
        s2.start(`Rendering ${content.frames.length} frames`)
        const paths = await client.renderFrames({
          frames: content.frames,
          outputDir: args.output,
          template: templateId,
        })
        s2.stop(`Rendered ${paths.length} frames`)

        for (const path of paths) {
          p.log.success(path)
        }

        p.outro(`Output: ${args.output}/`)
      } catch (error) {
        s.stop('Failed')
        p.log.error(error instanceof Error ? error.message : String(error))
        process.exit(1)
      }
    } else {
      const content = await client.generateContent({
        topic,
        type: args.type,
        style: args.style,
        frameCount: parseInt(args.frames, 10),
        template: templateId,
      })

      if (args['dry-run']) {
        console.log(JSON.stringify(content, null, 2))
        return
      }

      const paths = await client.renderFrames({
        frames: content.frames,
        outputDir: args.output,
        template: templateId,
      })
      console.log(JSON.stringify({ content, outputDir: args.output, files: paths }, null, 2))
    }
  },
})
