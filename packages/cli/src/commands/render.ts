import { defineCommand } from 'citty'
import * as p from '@clack/prompts'
import { loadConfig } from '../utils/config.ts'

export const renderCommand = defineCommand({
  meta: {
    name: 'render',
    description: 'Render slides to images',
  },
  args: {
    file: {
      type: 'positional',
      description: 'JSON file with slideshow data',
      required: false,
    },
    template: {
      type: 'string',
      description: 'Template to use (e.g. tiktok-basic, tiktok-devlog)',
      default: 'tiktok-basic',
    },
    output: {
      type: 'string',
      description: 'Output directory',
      default: './output',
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

    // Load slideshow data
    let data: { slides: Array<{ heading?: string; body: string; footnote?: string }>; hookText?: string }

    if (args.file) {
      data = await Bun.file(args.file).json()
    } else if (!process.stdin.isTTY) {
      const stdinText = await Bun.file('/dev/stdin').text()
      data = JSON.parse(stdinText.trim())
    } else {
      if (!args.json) p.log.error('Provide a file path or pipe slideshow JSON to stdin')
      else console.error(JSON.stringify({ error: 'No input provided' }))
      process.exit(1)
      return
    }

    if (!data.slides || !Array.isArray(data.slides)) {
      if (!args.json) p.log.error('Input must have a "slides" array')
      else console.error(JSON.stringify({ error: 'No slides array found' }))
      process.exit(1)
      return
    }

    const brand = typeof config.brand === 'string'
      ? { voice: '', tone: '', visual: { colors: ['#1a1a2e', '#16213e', '#0f3460', '#e94560'], fonts: ['Inter', 'JetBrains Mono'] } }
      : config.brand

    const dimensions = config.platform.dimensions.carousel ?? config.platform.dimensions.image
    const safeZone = config.platform.rules.textPlacement?.safeZone
    const outputDir = args.output

    const { renderSlides } = await import('views')

    if (!args.json) {
      const s = p.spinner()
      s.start(`Rendering ${data.slides.length} slides`)

      try {
        const paths = await renderSlides(data.slides, {
          brand,
          dimensions,
          safeZone,
          outputDir,
        })
        s.stop(`Rendered ${paths.length} slides`)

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
      const paths = await renderSlides(data.slides, {
        brand,
        dimensions,
        safeZone,
        outputDir,
      })
      console.log(JSON.stringify({ outputDir, files: paths }, null, 2))
    }
  },
})
