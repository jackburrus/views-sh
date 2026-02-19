import { test, expect, beforeEach, afterEach } from 'bun:test'
import { runPipeline } from './runner.ts'
import { packRun } from './pack.ts'
import { defineStep } from '../steps/defineStep.ts'
import { hash } from '../utils/hash.ts'
import { z } from 'zod'
import { rm, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import type { Platform } from '../platforms/types.ts'
import type { Provider } from '../providers/types.ts'
import type { BrandPack } from '../brand/types.ts'

const testPlatform: Platform = {
  id: 'test',
  version: '1.0.0',
  name: 'Test',
  formats: ['image'],
  dimensions: {
    video: { width: 1080, height: 1920, aspectRatio: '9:16' },
    carousel: { width: 1080, height: 1920, aspectRatio: '9:16' },
    image: { width: 1080, height: 1080, aspectRatio: '1:1' },
    text: { width: 0, height: 0, aspectRatio: 'n/a' },
  },
  limits: { maxDuration: 60 },
  rules: { hookWindow: 3 },
  export: { format: 'png' },
}

const testProvider: Provider = {
  id: 'mock',
  async complete() {
    return { text: 'ok', usage: { inputTokens: 0, outputTokens: 0 } }
  },
  async structured(params) {
    return { data: {} as any, text: 'ok', usage: { inputTokens: 0, outputTokens: 0 } }
  },
}

const testBrand: BrandPack = {
  voice: 'Casual',
  tone: 'friendly',
  visual: { colors: { primary: '#000', background: '#000', text: '#fff' }, fonts: { heading: 'sans-serif', body: 'sans-serif' } },
}

const simpleStep = defineStep({
  id: 'gen',
  version: '1',
  inputSchema: z.any(),
  outputSchema: z.any(),
  cacheKey: (inputs) => hash({ step: 'gen', inputs, t: Date.now() }),
  async run(ctx) {
    return ctx.writeArtifact('test.gen', { message: 'hello' })
  },
})

beforeEach(async () => {
  await rm('.views', { recursive: true, force: true }).catch(() => {})
  await rm(`${homedir()}/.views/cache`, { recursive: true, force: true }).catch(() => {})
})

afterEach(async () => {
  await rm('.views', { recursive: true, force: true }).catch(() => {})
  await rm(`${homedir()}/.views/cache`, { recursive: true, force: true }).catch(() => {})
})

test('packRun creates archive with manifest', async () => {
  const run = await runPipeline(
    { id: 'test-pack', steps: [simpleStep] },
    { platform: testPlatform, provider: testProvider, brand: testBrand },
    { topic: 'test' },
  )

  expect(run.status).toBe('completed')

  const result = await packRun(run.runId)

  expect(result.runId).toBe(run.runId)
  expect(result.files).toContain('run.json')
  expect(result.files).toContain('events.jsonl')
  expect(result.files).toContain('manifest.json')

  // Verify manifest exists
  const manifestFile = Bun.file(`.views/packs/${run.runId}/manifest.json`)
  expect(await manifestFile.exists()).toBe(true)

  const manifest = JSON.parse(await manifestFile.text())
  expect(manifest.runId).toBe(run.runId)
  expect(manifest.pipelineId).toBe('test-pack')
  expect(manifest.steps).toHaveLength(1)
  expect(manifest.steps[0].stepId).toBe('gen')
})

test('packRun includes artifact files', async () => {
  const run = await runPipeline(
    { id: 'test-pack-artifacts', steps: [simpleStep] },
    { platform: testPlatform, provider: testProvider, brand: testBrand },
    { topic: 'artifacts-test' },
  )

  const result = await packRun(run.runId)

  // Should have at least one artifact JSON
  const artifactFiles = result.files.filter(f => f.startsWith('artifacts/'))
  expect(artifactFiles.length).toBeGreaterThan(0)
})

test('packRun throws for missing run', async () => {
  expect(packRun('nonexistent')).rejects.toThrow('Run not found')
})

test('packRun with custom output path', async () => {
  const run = await runPipeline(
    { id: 'test-custom-path', steps: [simpleStep] },
    { platform: testPlatform, provider: testProvider, brand: testBrand },
    { topic: 'test' },
  )

  const customPath = '/tmp/views-pack-test'
  await rm(customPath, { recursive: true, force: true }).catch(() => {})

  const result = await packRun(run.runId, customPath)
  expect(result.outputPath).toContain(customPath)

  // Cleanup
  await rm(customPath, { recursive: true, force: true }).catch(() => {})
  await rm(`${customPath}.tar.gz`, { force: true }).catch(() => {})
})
