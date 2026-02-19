import type { ViewsClient } from '../client/types.ts'
import { generateSlideshow, type GenerateSlideshowParams, type SlideshowResult } from '../actions/slideshow/index.ts'

export function slideshowActions(client: ViewsClient) {
  return {
    generateSlideshow: (params: GenerateSlideshowParams): Promise<SlideshowResult> =>
      generateSlideshow(
        { platform: client.platform, provider: client.provider, brand: client.brand },
        params,
      ),
  }
}
