import type { ViewsClient, ViewsConfig } from './types.ts'
import type { BrandPack } from '../brand/types.ts'

function makeExtend(current: ViewsClient): ViewsClient['extend'] {
  return function extend<T extends Record<string, unknown>>(
    decorator: (client: ViewsClient) => T
  ): ViewsClient<T> {
    const extensions = decorator(current)
    const extended = { ...current, ...extensions } as ViewsClient<T>
    // Each level gets its own extend that closes over the correct object
    extended.extend = makeExtend(extended as ViewsClient) as any
    return extended
  } as any
}

export function createViews(config: ViewsConfig): ViewsClient {
  const brand: BrandPack = typeof config.brand === 'string'
    ? { voice: '', tone: '', visual: { colors: { primary: '#1a1a2e', background: '#000000', text: '#ffffff' }, fonts: { heading: 'sans-serif', body: 'sans-serif' } } }
    : config.brand

  const client: ViewsClient = {
    config,
    platform: config.platform,
    provider: config.provider,
    brand,
    extend: null as any,
  }
  client.extend = makeExtend(client)

  return client
}
