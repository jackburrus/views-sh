/** Position can be absolute px, percentage, or an anchor shortcut */
export type Position = number | `${number}%` | 'center' | 'start' | 'end'

export type LayoutConstraints = {
  x?: Position
  y?: Position
  width?: number | `${number}%`
  height?: number | `${number}%`
  anchor?: 'top-left' | 'top-center' | 'top-right' | 'center-left' | 'center' | 'center-right' | 'bottom-left' | 'bottom-center' | 'bottom-right'
  padding?: number | { top?: number; right?: number; bottom?: number; left?: number }
  margin?: number | { top?: number; right?: number; bottom?: number; left?: number }
}

export type TextStyle = {
  family?: string  // e.g. "@heading" or "Inter"
  size?: number
  weight?: 'normal' | 'bold' | 'light'
  color?: string   // e.g. "@text" or "#ffffff"
  align?: 'left' | 'center' | 'right'
  lineHeight?: number
  opacity?: number
  maxLines?: number
}

export type TextElement = {
  type: 'text'
  content: string
  style?: TextStyle
  layout?: LayoutConstraints
}

export type ImageElement = {
  type: 'image'
  src: string  // file path, URL, or data URI
  fit?: 'cover' | 'contain' | 'fill' | 'none'
  opacity?: number
  borderRadius?: number
  layout?: LayoutConstraints
}

export type ShapeElement = {
  type: 'shape'
  shape: 'rect' | 'circle' | 'line'
  fill?: string   // e.g. "@primary" or "#ff0000"
  stroke?: string
  strokeWidth?: number
  opacity?: number
  borderRadius?: number
  layout?: LayoutConstraints
}

export type ContainerElement = {
  type: 'container'
  elements: LayoutElement[]
  direction?: 'row' | 'column'
  gap?: number
  layout?: LayoutConstraints
}

export type LayoutElement = TextElement | ImageElement | ShapeElement | ContainerElement

export type Background = {
  color?: string
  gradient?: {
    type: 'linear' | 'radial'
    angle?: number
    stops: Array<{ offset: number; color: string; opacity?: number }>
  }
  image?: {
    src: string
    fit?: 'cover' | 'contain' | 'fill'
    opacity?: number
  }
}

/** A Frame replaces the old Slide — a single renderable page with positioned elements */
export type Frame = {
  elements: LayoutElement[]
  background?: Background
  width?: number
  height?: number
}

/** Top-level AI output: the full content specification */
export type ContentSpec = {
  type: string
  platform?: string
  frames: Frame[]
  caption?: string
  hashtags?: string[]
  metadata?: Record<string, unknown>
}
