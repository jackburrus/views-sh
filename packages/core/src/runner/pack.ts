import { mkdir } from 'node:fs/promises'
import type { Run } from './types.ts'

export type PackResult = {
  runId: string
  outputPath: string
  files: string[]
  sizeBytes: number
}

/** Pack a run into a portable directory, then tar.gz it */
export async function packRun(runId: string, outputPath?: string): Promise<PackResult> {
  const runDir = `.views/runs/${runId}`
  const runFile = Bun.file(`${runDir}/run.json`)

  if (!await runFile.exists()) {
    throw new Error(`Run not found: ${runId}`)
  }

  const run: Run = JSON.parse(await runFile.text())
  const packDir = outputPath ?? `.views/packs/${runId}`
  await mkdir(packDir, { recursive: true })

  const files: string[] = []

  // Copy run.json
  await Bun.write(`${packDir}/run.json`, await runFile.text())
  files.push('run.json')

  // Copy events.jsonl
  const eventsFile = Bun.file(`${runDir}/events.jsonl`)
  if (await eventsFile.exists()) {
    await Bun.write(`${packDir}/events.jsonl`, await eventsFile.text())
    files.push('events.jsonl')
  }

  // Copy all artifacts
  const artifactsDir = `${runDir}/artifacts`
  await mkdir(`${packDir}/artifacts`, { recursive: true })

  const artifactGlob = new Bun.Glob('*.json')
  try {
    for await (const file of artifactGlob.scan(artifactsDir)) {
      const content = await Bun.file(`${artifactsDir}/${file}`).text()
      await Bun.write(`${packDir}/artifacts/${file}`, content)
      files.push(`artifacts/${file}`)
    }
  } catch {
    // No artifacts directory
  }

  // Copy rendered files (PNGs, MP3s, etc.)
  const mediaGlob = new Bun.Glob('**/*.{png,jpg,mp3,mp4,wav}')
  try {
    for await (const file of mediaGlob.scan(artifactsDir)) {
      const srcPath = `${artifactsDir}/${file}`
      const destPath = `${packDir}/artifacts/${file}`
      const dir = destPath.substring(0, destPath.lastIndexOf('/'))
      await mkdir(dir, { recursive: true })
      const buffer = await Bun.file(srcPath).arrayBuffer()
      await Bun.write(destPath, buffer)
      files.push(`artifacts/${file}`)
    }
  } catch {
    // No media files
  }

  // Generate a manifest
  const manifest = {
    runId,
    pipelineId: run.pipelineId,
    status: run.status,
    createdAt: run.createdAt,
    packedAt: new Date().toISOString(),
    files,
    config: run.config,
    params: run.params,
    steps: run.steps.map(s => ({
      stepId: s.stepId,
      status: s.status,
      artifactId: s.artifactId,
    })),
  }
  await Bun.write(`${packDir}/manifest.json`, JSON.stringify(manifest, null, 2))
  files.push('manifest.json')

  // Create tar.gz
  const tarPath = `${packDir}.tar.gz`
  const proc = Bun.spawn(['tar', '-czf', tarPath, '-C', packDir, '.'], {
    stdout: 'pipe',
    stderr: 'pipe',
  })
  await proc.exited

  if (proc.exitCode !== 0) {
    // Fallback: just return the directory path
    return {
      runId,
      outputPath: packDir,
      files,
      sizeBytes: 0,
    }
  }

  const tarFile = Bun.file(tarPath)
  const sizeBytes = tarFile.size

  return {
    runId,
    outputPath: tarPath,
    files,
    sizeBytes,
  }
}
