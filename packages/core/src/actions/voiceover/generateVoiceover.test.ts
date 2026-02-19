import { test, expect, afterAll } from 'bun:test'
import { generateVoiceover, type TTSProvider } from './generateVoiceover.ts'
import { rm } from 'node:fs/promises'

const TEST_OUTPUT = '/tmp/views-voiceover-test'

const mockTTS: TTSProvider = {
  id: 'mock-tts',
  async synthesize({ text }) {
    // Return a small buffer simulating audio
    const header = Buffer.from('ID3') // Fake MP3 header
    const data = Buffer.alloc(text.length * 10) // Simulate audio proportional to text
    const buffer = Buffer.concat([header, data])
    const durationMs = text.length * 50 // ~50ms per character
    return { buffer, durationMs }
  },
}

afterAll(async () => {
  await rm(TEST_OUTPUT, { recursive: true, force: true }).catch(() => {})
})

test('generates voiceover segments for slides', async () => {
  const result = await generateVoiceover({
    slides: [
      { heading: 'Intro', body: 'Welcome to the show' },
      { heading: 'Point 1', body: 'First insight here' },
      { body: 'Body only slide' },
    ],
    tts: mockTTS,
    outputDir: TEST_OUTPUT,
  })

  expect(result.segments).toHaveLength(3)
  expect(result.totalDurationMs).toBeGreaterThan(0)

  // Each segment should have an audio path
  for (const segment of result.segments) {
    expect(segment.text.length).toBeGreaterThan(0)
    expect(segment.audioPath).toBeDefined()
    expect(segment.durationMs).toBeGreaterThan(0)

    // File should exist on disk
    const file = Bun.file(segment.audioPath!)
    expect(await file.exists()).toBe(true)
  }
})

test('combines heading and body for narration text', async () => {
  const result = await generateVoiceover({
    slides: [
      { heading: 'Title', body: 'Content' },
    ],
    tts: mockTTS,
    outputDir: `${TEST_OUTPUT}/combined`,
  })

  expect(result.segments[0]!.text).toBe('Title. Content')
})

test('handles slide with no text', async () => {
  const result = await generateVoiceover({
    slides: [
      { body: '' },
    ],
    tts: mockTTS,
    outputDir: `${TEST_OUTPUT}/empty`,
  })

  expect(result.segments[0]!.text).toBe('')
  expect(result.segments[0]!.audioPath).toBeUndefined()
})

test('creates numbered audio filenames', async () => {
  const result = await generateVoiceover({
    slides: [
      { body: 'First' },
      { body: 'Second' },
    ],
    tts: mockTTS,
    outputDir: `${TEST_OUTPUT}/numbered`,
  })

  expect(result.segments[0]!.audioPath).toContain('voiceover-01.mp3')
  expect(result.segments[1]!.audioPath).toContain('voiceover-02.mp3')
})
