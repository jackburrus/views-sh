import { defineCommand } from 'citty'
import * as p from '@clack/prompts'
import { loadConfig } from '../utils/config.ts'

export const renderCommand = defineCommand({
  meta: {
    name: 'render',
    description: 'Render frames to images',
  },
  args: {
    file: {
      type: 'positional',
      description: 'JSON file with content data (frames or slides)',
      required: false,
    },
    template: {
      type: 'string',
      description: 'Template to use (e.g. tiktok-basic, tiktok-devlog)',
    },
    output: {
      type: 'string',
      description: 'Output directory',
      default: './output',
    },
    'dry-run': {
      type: 'boolean',
      description: 'Show frame info without rendering',
      default: false,
    },
    json: {
      type: 'boolean',
      description: 'Output JSON',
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

    let data: any

    if (args.file) {
      data = await Bun.file(args.file).json()
    } else if (!process.stdin.isTTY) {
      const stdinText = await Bun.file('/dev/stdin').text()
      data = JSON.parse(stdinText.trim())
    } else {
      if (!args.json) p.log.error('Provide a file path or pipe JSON to stdin')
      else console.error(JSON.stringify({ error: 'No input provided' }))
      process.exit(1)
      return
    }

    const { renderFrames, resolveTemplate } = await import('views')

    const brand = typeof config.brand === 'string'
      ? {
          voice: '', tone: '',
          visual: {
            colors: { primary: '#1a1a2e', background: '#000000', text: '#ffffff', accent: '#e94560' },
            fonts: { heading: 'Inter', body: 'JetBrains Mono' },
          },
        }
      : config.brand

    const dimensions = config.platform.dimensions.carousel ?? config.platform.dimensions.image
    const outputDir = args.output

    // Support both new frames format and legacy slides format
    let frames = data.frames
    if (!frames && data.slides && Array.isArray(data.slides)) {
      // Convert legacy slides to frames using template
      const templateId = args.template ?? `${config.platform.id}-basic`
      const template = resolveTemplate(templateId)
      if (template) {
        frames = data.slides.map((slide: any, i: number) =>
          template.baseFrame({
            slotValues: {
              heading: slide.heading ?? '',
              body: slide.body ?? '',
              footnote: slide.footnote ?? '',
            },
            index: i,
            total: data.slides.length,
          })
        )
      }
    }

    if (!frames || !Array.isArray(frames)) {
      if (!args.json) p.log.error('Input must have a "frames" or "slides" array')
      else console.error(JSON.stringify({ error: 'No frames or slides array found' }))
      process.exit(1)
      return
    }

    if (args['dry-run']) {
      if (!args.json) {
        p.log.info(`${frames.length} frames to render`)
        for (let i = 0; i < frames.length; i++) {
          const f = frames[i]
          p.log.info(`  Frame ${i + 1}: ${f.elements?.length ?? 0} elements`)
        }
        p.outro('Dry run complete.')
      } else {
        console.log(JSON.stringify({ frames: frames.length }, null, 2))
      }
      return
    }

    if (!args.json) {
      const s = p.spinner()
      s.start(`Rendering ${frames.length} frames`)

      try {
        const paths = await renderFrames(frames, {
          brand,
          dimensions,
          outputDir,
        })
        s.stop(`Rendered ${paths.length} frames`)

        for (const path of paths) {
          p.log.success(path)
        }

        p.outro(`Output: ${outputDir}/`)
      } catch (error) {
        s.stop('Render failed')
        p.log.error(error instanceof Error ? error.message : String(error))
        process.exit(1)
      }
    } else {
      const paths = await renderFrames(frames, {
        brand,
        dimensions,
        outputDir,
      })
      console.log(JSON.stringify({ outputDir, files: paths }, null, 2))
    }
  },
})
