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

// --- Phase 1: Effects System ---

export type DropShadow = {
  offsetX: number
  offsetY: number
  blur: number
  color: string  // @token or hex
  spread?: number
}

export type Transform = {
  rotate?: number
  scale?: number | { x: number; y: number }
  skewX?: number
  skewY?: number
}

export type BlendMode =
  | 'normal' | 'multiply' | 'screen' | 'overlay'
  | 'darken' | 'lighten' | 'color-dodge' | 'color-burn'
  | 'hard-light' | 'soft-light' | 'difference' | 'exclusion'

export type ElementEffects = {
  dropShadow?: DropShadow
  blur?: number
  blendMode?: BlendMode
  transform?: Transform
}

// --- Phase 2: Enhanced Text ---

export type TextStyle = {
  family?: string  // e.g. "@heading" or "Inter"
  size?: number
  weight?: 'normal' | 'bold' | 'light'
  color?: string   // e.g. "@text" or "#ffffff"
  align?: 'left' | 'center' | 'right'
  lineHeight?: number
  opacity?: number
  maxLines?: number
  fontStyle?: 'normal' | 'italic'
  letterSpacing?: number
  textDecoration?: 'none' | 'underline' | 'line-through'
  textTransform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize'
  textShadow?: { offsetX: number; offsetY: number; blur: number; color: string }
  textStroke?: { width: number; color: string }
}

export type TextElement = {
  type: 'text'
  content: string
  style?: TextStyle
  layout?: LayoutConstraints
  effects?: ElementEffects
}

// --- Phase 3: Enhanced Images ---

export type ImageFilters = {
  blur?: number
  grayscale?: boolean
  sepia?: boolean
  brightness?: number  // multiplier (1 = normal)
  contrast?: number    // multiplier (1 = normal)
  saturation?: number  // multiplier (1 = normal)
  hue?: number         // degrees rotation
}

export type ImageElement = {
  type: 'image'
  src: string  // file path, URL, or data URI
  fit?: 'cover' | 'contain' | 'fill' | 'none'
  opacity?: number
  borderRadius?: number
  layout?: LayoutConstraints
  effects?: ElementEffects
  filters?: ImageFilters
  crop?: { focus?: 'entropy' | 'attention' | 'center' }
  tint?: string          // @token or hex
  mask?: string          // path to mask image
  blendMode?: BlendMode  // per-image composite blend
}

// --- Phase 4: Advanced Shapes ---

export type GradientFill = {
  type: 'linear' | 'radial'
  angle?: number
  stops: Array<{ offset: number; color: string; opacity?: number }>
}

export type ShapeElement = {
  type: 'shape'
  shape: 'rect' | 'circle' | 'line' | 'ellipse' | 'polygon' | 'path'
  fill?: string | GradientFill  // e.g. "@primary" or "#ff0000" or gradient
  stroke?: string
  strokeWidth?: number
  opacity?: number
  borderRadius?: number
  layout?: LayoutConstraints
  effects?: ElementEffects
  path?: string          // SVG path d (when shape='path')
  points?: number        // polygon vertices (3=triangle, 6=hexagon)
  innerRadius?: number   // 0-1, makes polygon a star
}

export type ContainerElement = {
  type: 'container'
  elements: LayoutElement[]
  direction?: 'row' | 'column'
  gap?: number
  layout?: LayoutConstraints
  effects?: ElementEffects
}

export type LayoutElement = TextElement | ImageElement | ShapeElement | ContainerElement

// --- Phase 5: Background Enhancements ---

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
    blur?: number              // frosted glass effect
    filters?: ImageFilters     // same filters as image elements
  }
  overlay?: {
    color: string              // @token or hex
    opacity: number
  }
}

// --- Phase 6: Post-Processing ---

export type FramePostProcess = {
  vignette?: { intensity: number; radius: number }
  colorGrade?: { brightness?: number; saturation?: number; hue?: number; gamma?: number }
  grain?: { intensity: number }
}

/** A Frame replaces the old Slide — a single renderable page with positioned elements */
export type Frame = {
  elements: LayoutElement[]
  background?: Background
  width?: number
  height?: number
  postProcess?: FramePostProcess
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
