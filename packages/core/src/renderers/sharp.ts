import type { Template } from './types.ts'
import type { BrandPack } from '../brand/types.ts'
import type { Frame } from '../layout/types.ts'
import { renderFrame, renderFrames } from '../layout/renderer.ts'

export type RenderTemplateOptions = {
  template: Template
  brand: BrandPack
  slotValues: Record<string, string>[]
}

/** Render a template to PNG buffers using slot values for each frame */
export async function renderTemplate(opts: RenderTemplateOptions): Promise<Buffer[]> {
  const { template, brand, slotValues } = opts
  const buffers: Buffer[] = []

  for (let i = 0; i < slotValues.length; i++) {
    const frame = template.baseFrame({
      slotValues: slotValues[i]!,
      index: i,
      total: slotValues.length,
    })
    const buffer = await renderFrame(frame, { brand, dimensions: template.dimensions })
    buffers.push(buffer)
  }

  return buffers
}

/** Render frames to disk */
export async function renderTemplateToFiles(
  opts: RenderTemplateOptions & { outputDir: string },
): Promise<string[]> {
  const frames: Frame[] = opts.slotValues.map((sv, i) =>
    opts.template.baseFrame({ slotValues: sv, index: i, total: opts.slotValues.length })
  )
  return renderFrames(frames, {
    brand: opts.brand,
    dimensions: opts.template.dimensions,
    outputDir: opts.outputDir,
  })
}
