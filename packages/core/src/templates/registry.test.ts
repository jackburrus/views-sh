import { test, expect, beforeEach } from 'bun:test'
import {
  registerTemplate,
  resolveTemplate,
  listTemplates,
  getTemplates,
  registerTemplates,
} from './registry.ts'
import type { Template } from './types.ts'

// The built-in templates are auto-registered by importing templates/index.ts
// Import it to ensure registration
import './index.ts'

test('built-in templates are registered', () => {
  const ids = listTemplates()
  expect(ids).toContain('tiktok-basic')
  expect(ids).toContain('tiktok-devlog')
  expect(ids).toContain('linkedin-carousel')
  expect(ids).toContain('instagram-carousel')
  expect(ids).toContain('instagram-story')
  expect(ids).toContain('youtube-thumbnail')
  expect(ids).toContain('twitter-card')
})

test('resolveTemplate returns correct template', () => {
  const template = resolveTemplate('tiktok-basic')
  expect(template).toBeDefined()
  expect(template!.id).toBe('tiktok-basic')
  expect(template!.name).toBe('TikTok Basic')
  expect(template!.platform).toBe('tiktok')
})

test('resolveTemplate returns undefined for unknown template', () => {
  const template = resolveTemplate('nonexistent')
  expect(template).toBeUndefined()
})

test('registerTemplate adds a custom template', () => {
  const custom: Template = {
    id: 'test-custom',
    name: 'Test Custom',
    platform: 'test',
    renderSlide: async () => Buffer.from('test'),
  }

  registerTemplate(custom)
  const resolved = resolveTemplate('test-custom')
  expect(resolved).toBeDefined()
  expect(resolved!.name).toBe('Test Custom')
})

test('getTemplates returns the full map', () => {
  const map = getTemplates()
  expect(map.size).toBeGreaterThanOrEqual(7)
})
