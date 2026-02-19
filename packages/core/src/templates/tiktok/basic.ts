import type { Template } from '../types.ts'
import { renderSlide } from '../../renderers/sharp.ts'

export const basicTemplate: Template = {
  id: 'tiktok-basic',
  name: 'TikTok Basic',
  platform: 'tiktok',

  async renderSlide(params) {
    return renderSlide({
      slide: params.slide,
      index: params.index,
      total: params.total,
      brand: params.brand,
      dimensions: params.dimensions,
      safeZone: { top: 150, bottom: 300 },
    })
  },
}
