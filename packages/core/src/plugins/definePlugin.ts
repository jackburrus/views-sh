import type { Plugin } from './types.ts'
import { registerTemplates } from '../templates/registry.ts'

/** Define and register a Views plugin */
export function definePlugin(plugin: Plugin): Plugin {
  // Auto-register templates when plugin is defined
  if (plugin.templates?.length) {
    registerTemplates(plugin.templates)
  }
  return plugin
}

const plugins = new Map<string, Plugin>()

/** Register a plugin (idempotent) */
export function registerPlugin(plugin: Plugin): void {
  if (plugins.has(plugin.id)) return
  plugins.set(plugin.id, plugin)
  if (plugin.templates?.length) {
    registerTemplates(plugin.templates)
  }
}

/** Get a registered plugin by ID */
export function getPlugin(id: string): Plugin | undefined {
  return plugins.get(id)
}

/** List all registered plugin IDs */
export function listPlugins(): string[] {
  return Array.from(plugins.keys())
}
