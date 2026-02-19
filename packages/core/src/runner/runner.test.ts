import { test, expect, beforeEach, afterEach } from 'bun:test'
import { runPipeline } from './runner.ts'
import { slideshow } from '../steps/slideshow.ts'
import { caption } from '../steps/caption.ts'
import { tiktok } from '../platforms/tiktok.ts'
import { mock } from '../providers/mock.ts'
import { pipeline } from '../utils/defineConfig.ts'
import type { BrandPack } from '../brand/types.ts'
import { rm } from 'node:fs/promises'
import { homedir } from 'node:os'

const testBrand: BrandPack = {
  voice: 'Casual',
  tone: 'friendly',
  visual: { colors: { primary: '#000', background: '#000', text: '#fff' }, fonts: { heading: 'Inter', body: 'Inter' } },
}

const mockSlideshow = {
  hookText: 'Test hook',
  slides: [
    { heading: 'Slide 1', body: 'Content' },
    { heading: 'Slide 2', body: 'More content' },
  ],
  caption: 'Test caption',
  hashtags: ['test'],
  style: 'educational',
}

const mockCaption = {
  caption: 'Generated caption for the slides',
  hashtags: ['test', 'content'],
}

// Clean up .views and global cache before/after tests
beforeEach(async () => {
  await rm('.views', { recursive: true, force: true }).catch(() => {})
  await rm(`${homedir()}/.views/cache`, { recursive: true, force: true }).catch(() => {})
})

afterEach(async () => {
  await rm('.views', { recursive: true, force: true }).catch(() => {})
  await rm(`${homedir()}/.views/cache`, { recursive: true, force: true }).catch(() => {})
})

test('runPipeline executes slideshow step', async () => {
  const def = pipeline('test-slideshow', (p) =>
    p.step(slideshow())
  )

  const run = await runPipeline(
    def,
    {
      platform: tiktok(),
      provider: mock(mockSlideshow),
      brand: testBrand,
    },
    { topic: 'test topic' },
  )

  expect(run.status).toBe('completed')
  expect(run.steps).toHaveLength(1)
  expect(run.steps[0]!.status).toBe('completed')
  expect(run.steps[0]!.artifactId).toBeDefined()
})

test('runPipeline executes multi-step pipeline', async () => {
  // Mock provider needs to return different things per call
  // For simplicity, we'll use the same mock and handle it in the test
  const def = pipeline('test-multi', (p) =>
    p.step(slideshow()).step(caption())
  )

  const run = await runPipeline(
    def,
    {
      platform: tiktok(),
      // Mock returns slideshow data for both calls - caption step will still work
      provider: mock(mockSlideshow),
      brand: testBrand,
    },
    { topic: 'test topic' },
  )

  expect(run.status).toBe('completed')
  expect(run.steps).toHaveLength(2)
  // First step may be cached from previous test (same inputs + config)
  expect(['completed', 'cached']).toContain(run.steps[0]!.status)
  expect(['completed', 'cached']).toContain(run.steps[1]!.status)
})

test('runPipeline creates run.json on disk', async () => {
  const def = pipeline('test-disk', (p) =>
    p.step(slideshow())
  )

  const run = await runPipeline(
    def,
    {
      platform: tiktok(),
      provider: mock(mockSlideshow),
      brand: testBrand,
    },
    { topic: 'persistence test' },
  )

  const runFile = Bun.file(`.views/runs/${run.runId}/run.json`)
  expect(await runFile.exists()).toBe(true)

  const persisted = await runFile.json()
  expect(persisted.runId).toBe(run.runId)
  expect(persisted.status).toBe('completed')
})

test('runPipeline creates events.jsonl', async () => {
  const def = pipeline('test-events', (p) =>
    p.step(slideshow())
  )

  const run = await runPipeline(
    def,
    {
      platform: tiktok(),
      provider: mock(mockSlideshow),
      brand: testBrand,
    },
    { topic: 'events test' },
  )

  const eventsFile = Bun.file(`.views/runs/${run.runId}/events.jsonl`)
  expect(await eventsFile.exists()).toBe(true)

  const events = (await eventsFile.text()).trim().split('\n').map(line => JSON.parse(line))
  expect(events.length).toBeGreaterThan(0)

  const types = events.map((e: { type: string }) => e.type)
  expect(types).toContain('run:start')
  expect(types).toContain('step:start')
  expect(types).toContain('step:complete')
  expect(types).toContain('run:complete')
})
