import { defineCommand } from 'citty'
import * as p from '@clack/prompts'

type Check = {
  name: string
  check: () => Promise<{ ok: boolean; message: string }>
}

const checks: Check[] = [
  {
    name: 'Bun runtime',
    async check() {
      const version = Bun.version
      return { ok: true, message: `v${version}` }
    },
  },
  {
    name: 'ANTHROPIC_API_KEY',
    async check() {
      const key = process.env.ANTHROPIC_API_KEY
      if (!key) return { ok: false, message: 'Not set. Run: export ANTHROPIC_API_KEY=sk-...' }
      return { ok: true, message: `Set (${key.slice(0, 8)}...)` }
    },
  },
  {
    name: 'views.config.ts',
    async check() {
      const exists = await Bun.file('views.config.ts').exists()
      if (!exists) return { ok: false, message: 'Not found. Run: views init' }
      return { ok: true, message: 'Found' }
    },
  },
  {
    name: 'brand.views.ts',
    async check() {
      const exists = await Bun.file('brand.views.ts').exists()
      if (!exists) return { ok: false, message: 'Not found. Run: views init' }
      return { ok: true, message: 'Found' }
    },
  },
  {
    name: '.views/ directory',
    async check() {
      const { stat } = await import('node:fs/promises')
      try {
        const s = await stat('.views')
        if (!s.isDirectory()) return { ok: false, message: 'Exists but is not a directory' }
        return { ok: true, message: 'Exists' }
      } catch {
        return { ok: false, message: 'Not found. Run: views init' }
      }
    },
  },
  {
    name: 'ffmpeg',
    async check() {
      try {
        const proc = Bun.spawn(['ffmpeg', '-version'], { stdout: 'pipe', stderr: 'pipe' })
        const text = await new Response(proc.stdout).text()
        await proc.exited
        if (proc.exitCode === 0) {
          const version = text.split('\n')[0]?.match(/ffmpeg version (\S+)/)?.[1] ?? 'unknown'
          return { ok: true, message: `v${version}` }
        }
        return { ok: false, message: 'Not working' }
      } catch {
        return { ok: false, message: 'Not installed (optional, needed for video rendering)' }
      }
    },
  },
  {
    name: 'Disk space',
    async check() {
      // Basic check - just make sure we can write
      try {
        const testPath = '.views/.doctor-test'
        await Bun.write(testPath, 'ok')
        const { unlink } = await import('node:fs/promises')
        await unlink(testPath)
        return { ok: true, message: 'Writable' }
      } catch {
        return { ok: false, message: 'Cannot write to .views/' }
      }
    },
  },
]

export const doctorCommand = defineCommand({
  meta: {
    name: 'doctor',
    description: 'Check your Views environment',
  },
  args: {
    json: {
      type: 'boolean',
      description: 'Output JSON',
      default: false,
    },
  },
  async run({ args }) {
    const results: Array<{ name: string; ok: boolean; message: string }> = []

    for (const { name, check } of checks) {
      const result = await check()
      results.push({ name, ...result })
    }

    if (args.json) {
      const allOk = results.every(r => r.ok)
      console.log(JSON.stringify({ ok: allOk, checks: results }, null, 2))
      return
    }

    p.intro('views doctor')

    let allOk = true
    for (const result of results) {
      if (result.ok) {
        p.log.success(`${result.name}: ${result.message}`)
      } else {
        p.log.error(`${result.name}: ${result.message}`)
        allOk = false
      }
    }

    if (allOk) {
      p.outro('All checks passed!')
    } else {
      p.outro('Some checks failed. Fix the issues above and run again.')
    }
  },
})
