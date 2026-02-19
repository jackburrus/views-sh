import type { Template } from '../templates/types.ts'
import type { ViewsClient } from '../client/types.ts'
import type { Step } from '../steps/types.ts'
import type { CustomElementType } from '../layout/elementRegistry.ts'

export type PluginCommand = {
  name: string
  description: string
  args?: Record<string, { type: string; description?: string; required?: boolean; default?: unknown }>
  run: (args: Record<string, unknown>) => Promise<void>
}

export type PluginHooks = {
  onRegister?: () => void
  beforeRender?: (frame: unknown) => unknown
  afterRender?: (buffer: Buffer) => Buffer | Promise<Buffer>
}

export type Plugin = {
  /** Unique plugin identifier */
  id: string
  /** Human-readable name */
  name: string
  /** Plugin version */
  version: string
  /** Templates provided by this plugin */
  templates?: Template[]
  /** Pipeline steps provided by this plugin */
  steps?: Step[]
  /** Custom layout element types */
  elementTypes?: CustomElementType[]
  /** CLI commands provided by this plugin */
  commands?: PluginCommand[]
  /** Lifecycle hooks */
  hooks?: PluginHooks
  /** Decorator to extend the client with new actions */
  decorator?: (client: ViewsClient) => Record<string, unknown>
}
