import { test, expect } from 'bun:test'
import { definePlugin, registerPlugin, getPlugin, listPlugins } from './definePlugin.ts'
import { resolveTemplate } from '../templates/registry.ts'
import type { Template } from '../templates/types.ts'

// Ensure built-in templates are registered
import '../templates/index.ts'

test('definePlugin registers templates automatically', () => {
  const mockTemplate: Template = {
    id: 'plugin-test-template',
    name: 'Plugin Test',
    platform: 'test',
    renderSlide: async () => Buffer.from('test'),
  }

  const plugin = definePlugin({
    id: 'test-plugin',
    name: 'Test Plugin',
    version: '1.0.0',
    templates: [mockTemplate],
  })

  expect(plugin.id).toBe('test-plugin')

  // Template should be registered in global registry
  const resolved = resolveTemplate('plugin-test-template')
  expect(resolved).toBeDefined()
  expect(resolved!.name).toBe('Plugin Test')
})

test('registerPlugin is idempotent', () => {
  const plugin = {
    id: 'idempotent-plugin',
    name: 'Idempotent',
    version: '1.0.0',
  }

  registerPlugin(plugin)
  registerPlugin(plugin) // should not throw

  const resolved = getPlugin('idempotent-plugin')
  expect(resolved).toBeDefined()
  expect(resolved!.name).toBe('Idempotent')
})

test('listPlugins returns registered plugin IDs', () => {
  registerPlugin({
    id: 'list-test-plugin',
    name: 'List Test',
    version: '1.0.0',
  })

  const ids = listPlugins()
  expect(ids).toContain('list-test-plugin')
})

test('plugin with decorator', () => {
  const plugin = definePlugin({
    id: 'decorator-plugin',
    name: 'Decorator Plugin',
    version: '1.0.0',
    decorator: (client) => ({
      customAction: () => 'hello from plugin',
    }),
  })

  expect(plugin.decorator).toBeDefined()
  // Decorator can be used with client.extend()
  const result = plugin.decorator!({} as any)
  expect((result as any).customAction()).toBe('hello from plugin')
})
