import type { ViewsClient } from '../client/types.ts'
import { generateCaption, type GenerateCaptionParams, type CaptionResult } from '../actions/caption/index.ts'

export function captionActions(client: ViewsClient) {
  return {
    generateCaption: (params: GenerateCaptionParams): Promise<CaptionResult> =>
      generateCaption(
        { platform: client.platform, provider: client.provider, brand: client.brand },
        params,
      ),
  }
}
