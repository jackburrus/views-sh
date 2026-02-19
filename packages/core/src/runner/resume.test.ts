import { test, expect, beforeEach, afterEach } from 'bun:test'
import { runPipeline, resumePipeline } from './runner.ts'
import { defineStep } from '../steps/defineStep.ts'
import { hash } from '../utils/hash.ts'
import { z } from 'zod'
import { rm } from 'node:fs/promises'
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

let callCount = 0

const passingStep = defineStep({
  id: 'step-a',
  version: '1',
  inputSchema: z.any(),
  outputSchema: z.any(),
  cacheKey: (inputs, config) => hash({ step: 'step-a', inputs }),
  async run(ctx) {
    callCount++
    return ctx.writeArtifact('test.a', { value: 'from-a' })
  },
})

let failOnFirstRun = true

const sometimesFailingStep = defineStep({
  id: 'step-b',
  version: '1',
  inputSchema: z.any(),
  outputSchema: z.any(),
  cacheKey: (inputs, config) => hash({ step: 'step-b', inputs, attempt: failOnFirstRun ? 1 : 2 }),
  async run(ctx) {
    callCount++
    if (failOnFirstRun) {
      failOnFirstRun = true
      throw new Error('Intentional failure')
    }
    return ctx.writeArtifact('test.b', { value: 'from-b' })
  },
})

beforeEach(async () => {
  callCount = 0
  failOnFirstRun = true
  await rm('.views', { recursive: true, force: true }).catch(() => {})
  await rm(`${homedir()}/.views/cache`, { recursive: true, force: true }).catch(() => {})
})

afterEach(async () => {
  await rm('.views', { recursive: true, force: true }).catch(() => {})
  await rm(`${homedir()}/.views/cache`, { recursive: true, force: true }).catch(() => {})
})

test('resumePipeline resumes from failed step', async () => {
  const pipelineDef = {
    id: 'test-resume',
    steps: [passingStep, sometimesFailingStep],
  }

  const config = {
    platform: testPlatform,
    provider: testProvider,
    brand: testBrand,
  }

  // First run: step-a passes, step-b fails
  const run1 = await runPipeline(pipelineDef, config, { topic: 'test' })
  expect(run1.status).toBe('failed')
  expect(run1.steps[0]!.status).toBe('completed')
  expect(run1.steps[1]!.status).toBe('failed')

  // Reset for resume
  failOnFirstRun = false
  callCount = 0

  // Resume: step-a should use cache, step-b should succeed
  const run2 = await resumePipeline(run1.runId, pipelineDef, config)
  expect(run2.status).toBe('completed')
  expect(run2.steps[0]!.status).toBe('completed') // preserved from first run
  expect(run2.steps[1]!.status).toBe('completed') // re-executed successfully
})

test('resumePipeline throws for non-failed run', async () => {
  const pipelineDef = {
    id: 'test-resume-pass',
    steps: [passingStep],
  }

  const config = {
    platform: testPlatform,
    provider: testProvider,
    brand: testBrand,
  }

  const run = await runPipeline(pipelineDef, config, { topic: 'test' })
  expect(run.status).toBe('completed')

  expect(
    resumePipeline(run.runId, pipelineDef, config)
  ).rejects.toThrow('not in failed state')
})

test('resumePipeline throws for missing run', async () => {
  expect(
    resumePipeline('nonexistent', { id: 'x', steps: [] }, {
      platform: testPlatform,
      provider: testProvider,
      brand: testBrand,
    })
  ).rejects.toThrow('Run not found')
})
