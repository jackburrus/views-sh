import { homedir } from 'node:os'
import { mkdir } from 'node:fs/promises'
import type { Artifact } from '../artifacts/types.ts'

const GLOBAL_CACHE_DIR = `${homedir()}/.views/cache`

export async function getCacheDir(): Promise<string> {
  await mkdir(GLOBAL_CACHE_DIR, { recursive: true })
  return GLOBAL_CACHE_DIR
}

export async function readCache<T>(cacheKey: string): Promise<Artifact<T> | null> {
  const path = `${GLOBAL_CACHE_DIR}/${cacheKey}/artifact.json`
  const file = Bun.file(path)
  if (!await file.exists()) return null
  const content = await file.text()
  return JSON.parse(content) as Artifact<T>
}

export async function writeCache<T>(cacheKey: string, artifact: Artifact<T>): Promise<void> {
  const dir = `${GLOBAL_CACHE_DIR}/${cacheKey}`
  await mkdir(dir, { recursive: true })
  await Bun.write(`${dir}/artifact.json`, JSON.stringify(artifact, null, 2))
}

export async function listCacheEntries(): Promise<string[]> {
  const glob = new Bun.Glob('*/artifact.json')
  const entries: string[] = []
  try {
    for await (const file of glob.scan(GLOBAL_CACHE_DIR)) {
      entries.push(file.replace('/artifact.json', ''))
    }
  } catch {
    // Cache dir may not exist
  }
  return entries
}

export async function clearCache(): Promise<void> {
  const { rm } = await import('node:fs/promises')
  try {
    await rm(GLOBAL_CACHE_DIR, { recursive: true, force: true })
  } catch {
    // Already gone
  }
}
