import type { Template } from '../templates/types.ts'
import type { ViewsClient } from '../client/types.ts'

export type Plugin = {
  /** Unique plugin identifier */
  id: string
  /** Human-readable name */
  name: string
  /** Plugin version */
  version: string
  /** Templates provided by this plugin */
  templates?: Template[]
  /** Decorator to extend the client with new actions */
  decorator?: (client: ViewsClient) => Record<string, unknown>
}
