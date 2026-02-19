import { test, expect, beforeAll, afterAll, beforeEach, afterEach } from 'bun:test'
import { runPipeline } from './runner.ts'
import { defineStep } from '../steps/defineStep.ts'
import { hash } from '../utils/hash.ts'
import { z } from 'zod'
import { rm } from 'node:fs/promises'
import { homedir } from 'node:os'
import type { Platform } from '../platforms/types.ts'
import type { Provider } from '../providers/types.ts'
import type { BrandPack } from '../brand/types.ts'
import { listArtifacts } from './artifacts.ts'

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
  cacheKey: (inputs) => hash({ step: 'gen-serve', inputs, t: Date.now() }),
  async run(ctx) {
    return ctx.writeArtifact('test.gen', { message: 'hello from serve test' })
  },
})

let testRunId: string

beforeAll(async () => {
  await rm('.views', { recursive: true, force: true }).catch(() => {})
  await rm(`${homedir()}/.views/cache`, { recursive: true, force: true }).catch(() => {})

  const run = await runPipeline(
    { id: 'test-serve', steps: [simpleStep] },
    { platform: testPlatform, provider: testProvider, brand: testBrand },
    { topic: 'serve-test' },
  )
  testRunId = run.runId
})

afterAll(async () => {
  await rm('.views', { recursive: true, force: true }).catch(() => {})
  await rm(`${homedir()}/.views/cache`, { recursive: true, force: true }).catch(() => {})
})

test('run.json is persisted to disk', async () => {
  const file = Bun.file(`.views/runs/${testRunId}/run.json`)
  expect(await file.exists()).toBe(true)

  const run = JSON.parse(await file.text())
  expect(run.runId).toBe(testRunId)
  expect(run.status).toBe('completed')
})

test('events.jsonl is persisted to disk', async () => {
  const file = Bun.file(`.views/runs/${testRunId}/events.jsonl`)
  expect(await file.exists()).toBe(true)

  const text = await file.text()
  const events = text.trim().split('\n').map(line => JSON.parse(line))
  expect(events.length).toBeGreaterThan(0)

  const types = events.map((e: any) => e.type)
  expect(types).toContain('run:start')
  expect(types).toContain('step:start')
  expect(types).toContain('step:complete')
  expect(types).toContain('run:complete')
})

test('listArtifacts returns artifacts for run', async () => {
  const artifacts = await listArtifacts(testRunId)
  expect(artifacts.length).toBeGreaterThan(0)
  expect(artifacts[0]!.type).toBe('test.gen')
})
