import type { BrandPack } from '../brand/types.ts'

export type Slide = {
  index?: number
  heading?: string
  body: string
  footnote?: string
  background?: string
  textColor?: string
}

export type Template = {
  id: string
  name: string
  platform: string
  /** Render a single slide to an image buffer */
  renderSlide: (params: {
    slide: Slide
    index: number
    total: number
    brand: BrandPack
    dimensions: { width: number; height: number }
  }) => Promise<Buffer>
}
