import type { Frame } from '../layout/types.ts'

export type TemplateSlot = {
  name: string
  accepts: ('text' | 'image' | 'shape')[]
  required?: boolean
  default?: string
  description?: string
}

export type Template = {
  id: string
  name: string
  platform: string
  description?: string
  tags?: string[]
  dimensions: { width: number; height: number }
  slots: TemplateSlot[]
  /** Build the base frame for this template, optionally filling slots */
  baseFrame: (params: {
    slotValues: Record<string, string>
    index: number
    total: number
  }) => Frame
}
