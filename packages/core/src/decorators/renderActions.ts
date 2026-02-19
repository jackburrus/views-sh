import type { ViewsClient } from '../client/types.ts'
import type { Frame } from '../layout/types.ts'
import { renderFrame, renderFrames } from '../layout/renderer.ts'
import { resolveTemplate } from '../templates/registry.ts'

export type RenderParams = {
  frames: Frame[]
  outputDir?: string
  template?: string
}

export function renderActions(client: ViewsClient) {
  return {
    renderFrames: async (params: RenderParams) => {
      const dimensions = client.platform.dimensions.carousel ?? client.platform.dimensions.image
      const outputDir = params.outputDir ?? './output'

      // If a template is specified, use it to build frames from slot values
      if (params.template) {
        const template = resolveTemplate(params.template)
        if (template) {
          // Use the template's dimensions
          return renderFrames(params.frames, {
            brand: client.brand,
            dimensions: template.dimensions,
            outputDir,
          })
        }
      }

      return renderFrames(params.frames, {
        brand: client.brand,
        dimensions,
        outputDir,
      })
    },

    renderSingleFrame: async (frame: Frame) => {
      const dimensions = client.platform.dimensions.carousel ?? client.platform.dimensions.image
      return renderFrame(frame, { brand: client.brand, dimensions })
    },
  }
}
