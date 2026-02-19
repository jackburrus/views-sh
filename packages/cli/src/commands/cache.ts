import { defineCommand } from 'citty'
import * as p from '@clack/prompts'

const lsCommand = defineCommand({
  meta: { name: 'ls', description: 'List cached artifacts' },
  args: {
    json: {
      type: 'boolean',
      description: 'Output JSON',
      default: false,
    },
  },
  async run({ args }) {
    const { listCacheEntries, getCacheDir } = await import('views')
    const entries = await listCacheEntries()

    if (args.json) {
      const cacheDir = await getCacheDir()
      console.log(JSON.stringify({ cacheDir, entries, count: entries.length }, null, 2))
      return
    }

    if (entries.length === 0) {
      p.log.info('Cache is empty')
      return
    }
    p.log.info(`${entries.length} cached artifact(s):`)
    for (const entry of entries) {
      p.log.info(`  ${entry}`)
    }
  },
})

const clearCommand = defineCommand({
  meta: { name: 'clear', description: 'Clear all cached artifacts' },
  args: {
    json: {
      type: 'boolean',
      description: 'Output JSON',
      default: false,
    },
    force: {
      type: 'boolean',
      description: 'Skip confirmation',
      default: false,
    },
  },
  async run({ args }) {
    const { clearCache, listCacheEntries } = await import('views')

    if (!args.json && !args.force) {
      const confirm = await p.confirm({
        message: 'Clear all cached artifacts?',
        initialValue: false,
      })
      if (p.isCancel(confirm) || !confirm) {
        p.cancel('Cancelled')
        return
      }
    }

    const entriesBefore = await listCacheEntries()
    await clearCache()

    if (args.json) {
      console.log(JSON.stringify({ cleared: entriesBefore.length, status: 'ok' }, null, 2))
      return
    }

    p.log.success(`Cache cleared (${entriesBefore.length} entries removed)`)
  },
})

export const cacheCommand = defineCommand({
  meta: {
    name: 'cache',
    description: 'Manage the artifact cache',
  },
  subCommands: {
    ls: lsCommand,
    clear: clearCommand,
  },
})
