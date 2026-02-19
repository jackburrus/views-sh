import type { ViewsClient } from '../client/types.ts'
import { renderSlides } from '../renderers/sharp.ts'
import type { Slide } from '../renderers/types.ts'

export type RenderParams = {
  slides: Slide[]
  outputDir?: string
  template?: string
}

export function renderActions(client: ViewsClient) {
  return {
    renderSlides: async (params: RenderParams) => {
      const dimensions = client.platform.dimensions.carousel ?? client.platform.dimensions.image
      const safeZone = client.platform.rules.textPlacement?.safeZone
      const outputDir = params.outputDir ?? './output'

      return renderSlides(params.slides, {
        brand: client.brand,
        dimensions,
        safeZone,
        outputDir,
      })
    },
  }
}
