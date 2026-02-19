import type { ViewsClient } from '../client/types.ts'
import { generateContent, type GenerateContentParams, type ContentResult } from '../actions/content/index.ts'

export function contentActions(client: ViewsClient) {
  return {
    generateContent: (params: GenerateContentParams): Promise<ContentResult> =>
      generateContent(
        { platform: client.platform, provider: client.provider, brand: client.brand },
        params,
      ),
  }
}
