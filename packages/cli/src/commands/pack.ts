import { defineCommand } from 'citty'
import * as p from '@clack/prompts'

export const packCommand = defineCommand({
  meta: {
    name: 'pack',
    description: 'Pack a run into a portable archive',
  },
  args: {
    runId: {
      type: 'positional',
      description: 'Run ID to pack',
      required: true,
    },
    output: {
      type: 'string',
      alias: 'o',
      description: 'Output path (default: .views/packs/<runId>)',
    },
    json: {
      type: 'boolean',
      description: 'Output JSON',
      default: false,
    },
  },
  async run({ args }) {
    const { packRun } = await import('views')

    if (!args.json) p.intro(`views pack ${args.runId}`)

    try {
      if (!args.json) {
        const s = p.spinner()
        s.start('Packing run...')

        const result = await packRun(args.runId, args.output)
        s.stop('Packed')

        p.log.success(`Archive: ${result.outputPath}`)
        p.log.info(`Files: ${result.files.length}`)
        if (result.sizeBytes > 0) {
          const sizeMB = (result.sizeBytes / 1024 / 1024).toFixed(2)
          p.log.info(`Size: ${sizeMB} MB`)
        }
        p.outro(`Share this archive or extract with: tar -xzf ${result.outputPath}`)
      } else {
        const result = await packRun(args.runId, args.output)
        console.log(JSON.stringify(result, null, 2))
      }
    } catch (error) {
      if (args.json) {
        console.error(JSON.stringify({ error: error instanceof Error ? error.message : String(error) }))
      } else {
        p.log.error(error instanceof Error ? error.message : String(error))
      }
      process.exit(1)
    }
  },
})
