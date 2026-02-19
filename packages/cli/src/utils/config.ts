import type { ViewsConfig } from 'views'
import { resolve } from 'node:path'

export async function loadConfig(): Promise<ViewsConfig | null> {
  const configPath = resolve(process.cwd(), 'views.config.ts')
  const file = Bun.file(configPath)

  if (!await file.exists()) return null

  try {
    const mod = await import(configPath)
    return mod.default as ViewsConfig
  } catch (error) {
    console.error('Failed to load views.config.ts:', error)
    return null
  }
}
