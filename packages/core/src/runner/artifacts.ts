import { hash } from '../utils/hash.ts'
import type { Artifact } from '../artifacts/types.ts'

const VIEWS_DIR = '.views'

function getRunDir(runId: string): string {
  return `${VIEWS_DIR}/runs/${runId}`
}

function getArtifactsDir(runId: string): string {
  return `${getRunDir(runId)}/artifacts`
}

export async function writeArtifact<T>(
  runId: string,
  type: string,
  data: T,
  producer: { stepId: string; stepVersion: string },
  opts?: {
    inputRefs?: string[]
    files?: Array<{ path: string; mimeType: string; sizeBytes: number }>
    metrics?: Artifact['metrics']
    promptRef?: Artifact['promptRef']
  }
): Promise<Artifact<T>> {
  const artifactId = hash({ type, data, producer })
  const artifact: Artifact<T> = {
    id: artifactId,
    type,
    schemaVersion: 1,
    producer,
    inputRefs: opts?.inputRefs ?? [],
    data,
    files: opts?.files ?? [],
    metrics: opts?.metrics ?? { durationMs: 0 },
    promptRef: opts?.promptRef,
    createdAt: new Date().toISOString(),
  }

  const dir = getArtifactsDir(runId)
  await Bun.write(`${dir}/${producer.stepId}-${artifactId}.json`, JSON.stringify(artifact, null, 2))

  return artifact
}

export async function readArtifact<T>(runId: string, artifactId: string): Promise<Artifact<T> | null> {
  const dir = getArtifactsDir(runId)
  const glob = new Bun.Glob(`*-${artifactId}.json`)
  for await (const file of glob.scan(dir)) {
    const content = await Bun.file(`${dir}/${file}`).text()
    return JSON.parse(content) as Artifact<T>
  }
  return null
}

export async function listArtifacts(runId: string): Promise<Artifact[]> {
  const dir = getArtifactsDir(runId)
  const artifacts: Artifact[] = []
  const glob = new Bun.Glob('*.json')
  try {
    for await (const file of glob.scan(dir)) {
      const content = await Bun.file(`${dir}/${file}`).text()
      artifacts.push(JSON.parse(content))
    }
  } catch {
    // Directory might not exist yet
  }
  return artifacts
}

export async function ensureRunDir(runId: string): Promise<void> {
  const dir = getRunDir(runId)
  const { mkdir } = await import('node:fs/promises')
  await mkdir(`${dir}/artifacts`, { recursive: true })
  await mkdir(`${dir}/cache-refs`, { recursive: true })
}
