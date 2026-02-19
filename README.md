# views.sh

A composable TypeScript SDK for generating, rendering, and publishing platform-native content. Build carousels, stories, thumbnails, and more for TikTok, Instagram, YouTube, LinkedIn, and Twitter — powered by AI content generation and a flexible frame-based layout engine.

```
bun install views
```

## Table of Contents

- [Quick Start](#quick-start)
- [Core Concepts](#core-concepts)
- [Brand System](#brand-system)
- [Layout Engine](#layout-engine)
- [Templates](#templates)
- [Content Generation](#content-generation)
- [Image-to-Template](#image-to-template)
- [Rendering](#rendering)
- [Pipeline System](#pipeline-system)
- [Plugin System](#plugin-system)
- [CLI](#cli)
- [API Reference](#api-reference)

---

## Quick Start

### Programmatic Usage

```ts
import {
  createViews,
  contentActions,
  renderActions,
  defineBrand,
} from 'views'
import { tiktok } from 'views/platforms'
import { anthropic } from 'views/providers'

const client = createViews({
  platform: tiktok(),
  provider: anthropic({ apiKey: process.env.ANTHROPIC_API_KEY }),
  brand: defineBrand({
    voice: 'Casual and direct',
    tone: 'confident',
    visual: {
      colors: {
        primary: '#1a1a2e',
        secondary: '#16213e',
        accent: '#e94560',
        background: '#0f3460',
        text: '#ffffff',
      },
      fonts: {
        heading: 'Inter',
        body: 'JetBrains Mono',
      },
    },
  }),
})
  .extend(contentActions)
  .extend(renderActions)

// Generate content
const content = await client.generateContent({
  topic: '5 TypeScript tips every developer should know',
  type: 'carousel',
  style: 'educational',
  frameCount: 8,
})

// Render to PNG files
const paths = await client.renderFrames({
  frames: content.frames,
  outputDir: './output',
})

console.log(`Rendered ${paths.length} frames`)
console.log(`Caption: ${content.caption}`)
console.log(`Hashtags: ${content.hashtags?.map(t => '#' + t).join(' ')}`)
```

### CLI Usage

```bash
# Interactive content creation
views create "5 tips for better TypeScript"

# With options
views create "React hooks explained" --platform tiktok --style educational --frames 10

# Dry run (see content spec without rendering)
views create "API design patterns" --dry-run

# JSON output for piping
views create "Docker basics" --json | jq '.content.frames | length'

# Analyze an image to extract a template
views analyze ./screenshot.png --platform instagram
```

---

## Core Concepts

### The Client

The `ViewsClient` is the central entry point. Create one with `createViews()` and extend it with decorators to add capabilities:

```ts
import { createViews, contentActions, renderActions, imageTemplateActions } from 'views'

const client = createViews({
  platform: tiktok(),
  provider: anthropic({ apiKey: '...' }),
  brand: myBrand,
})
  .extend(contentActions)       // adds .generateContent()
  .extend(renderActions)        // adds .renderFrames(), .renderSingleFrame()
  .extend(imageTemplateActions) // adds .analyzeImage()
```

Each `.extend()` call is type-safe — TypeScript knows exactly which methods are available based on which decorators you've composed.

### Architecture Overview

```
Brand + Platform + Provider
        │
        ▼
  ┌─────────────┐     ┌──────────────┐
  │   Content    │────▶│  ContentSpec  │
  │  Generation  │     │  (frames,    │
  │  (AI)        │     │   caption,   │
  └─────────────┘     │   hashtags)  │
                       └──────┬───────┘
                              │
                  ┌───────────┼───────────┐
                  ▼           ▼           ▼
            ┌──────────┐ ┌────────┐ ┌──────────┐
            │ Template │ │ Direct │ │ Resolver │
            │ (slots)  │ │ Render │ │ (tokens) │
            └────┬─────┘ └───┬────┘ └────┬─────┘
                 │            │           │
                 ▼            ▼           ▼
            ┌─────────────────────────────────┐
            │     SVG Builder → sharp → PNG    │
            └─────────────────────────────────┘
```

---

## Brand System

The brand system defines your visual identity using semantic roles instead of raw values. Brand tokens like `@primary` and `@heading` are resolved at render time.

### Defining a Brand

```ts
import { defineBrand } from 'views'

const brand = defineBrand({
  // Voice and tone guide AI content generation
  voice: 'Casual and direct, like talking to a friend who codes',
  tone: 'confident',

  // Words/phrases the AI should never use
  taboo: ['synergy', 'leverage', 'disrupt'],

  // Formatting conventions
  formatting: {
    emojis: false,
    maxSentenceLength: 20,
    bulletStyle: 'dash',
  },

  // CTA preferences
  cta: {
    style: 'question',      // 'soft' | 'direct' | 'question'
    defaultAction: 'Follow for more',
  },

  // Claims policy
  claims: {
    requireSources: true,
    bannedClaims: ['fastest', '#1'],
  },

  // Visual identity
  visual: {
    colors: {
      primary: '#1a1a2e',        // required
      secondary: '#16213e',      // optional
      accent: '#e94560',         // optional
      background: '#0f3460',     // required
      text: '#ffffff',           // required
      textSecondary: '#cccccc',  // optional
    },
    fonts: {
      heading: 'Inter',          // required
      body: 'JetBrains Mono',   // required
      caption: 'Roboto',        // optional
    },
    logo: {
      path: './assets/logo.png',
      width: 200,
      height: 50,
    },
  },

  // Canonical spellings
  terminology: {
    'typescript': 'TypeScript',
    'javascript': 'JavaScript',
    'nodejs': 'Node.js',
  },
})
```

### Brand Tokens

Brand tokens are string references that get resolved to concrete values at render time. Use them in layout elements instead of hardcoded values:

| Token | Resolves To |
|-------|------------|
| `@primary` | `colors.primary` |
| `@secondary` | `colors.secondary` |
| `@accent` | `colors.accent` |
| `@background` | `colors.background` |
| `@text` | `colors.text` |
| `@textSecondary` | `colors.textSecondary` |
| `@heading` | `fonts.heading` |
| `@body` | `fonts.body` |
| `@caption` | `fonts.caption` |

```ts
import { resolveToken, isBrandToken, resolveTokenOrValue, resolveBrand } from 'views'

// Check if a string is a valid brand token
isBrandToken('@primary')    // true
isBrandToken('#ff0000')     // false

// Resolve a token to its value
resolveToken('@primary', brand)  // '#1a1a2e'
resolveToken('@heading', brand)  // 'Inter'

// Resolve token or pass through raw values
resolveTokenOrValue('@primary', brand)  // '#1a1a2e'
resolveTokenOrValue('#ff0000', brand)   // '#ff0000'

// Get all resolved brand values
const resolved = resolveBrand(brand)
resolved.colors.primary  // '#1a1a2e'
resolved.fonts.heading   // 'Inter'
resolved.logo?.path      // './assets/logo.png'
```

---

## Layout Engine

The layout engine is built around **Frames** — individual renderable pages containing positioned elements.

### Frame

A `Frame` is the atomic rendering unit (replaces the old `Slide`):

```ts
import type { Frame } from 'views'

const frame: Frame = {
  elements: [
    {
      type: 'text',
      content: 'Hello World',
      style: { family: '@heading', size: 64, weight: 'bold', color: '@text', align: 'center' },
      layout: { x: 80, y: 200, width: 920 },
    },
    {
      type: 'shape',
      shape: 'rect',
      fill: '@accent',
      layout: { x: 0, y: 0, width: 1080, height: 4 },
    },
  ],
  background: { color: '@primary' },
}
```

### Element Types

#### Text Element

```ts
{
  type: 'text',
  content: 'Your text here',
  style: {
    family: '@heading',       // font family or brand token
    size: 64,                 // font size in px
    weight: 'bold',           // 'normal' | 'bold' | 'light'
    color: '@text',           // color or brand token
    align: 'center',          // 'left' | 'center' | 'right'
    lineHeight: 1.4,          // line height multiplier
    opacity: 0.9,             // 0-1
    maxLines: 3,              // truncate after N lines
    fontStyle: 'italic',      // 'normal' | 'italic'
    letterSpacing: 2,         // letter spacing in px
    textDecoration: 'underline', // 'none' | 'underline' | 'line-through'
    textTransform: 'uppercase',  // 'none' | 'uppercase' | 'lowercase' | 'capitalize'
    textShadow: {             // text-specific shadow
      offsetX: 2, offsetY: 2,
      blur: 4, color: '#000',
    },
    textStroke: {             // outlined text (stroke rendered behind fill)
      width: 2, color: '#000',
    },
  },
  layout: {
    x: 80,                    // absolute px, percentage, or anchor
    y: 200,
    width: 920,
    height: 200,
    anchor: 'top-left',       // anchor point for positioning
    padding: 16,              // uniform padding, or { top, right, bottom, left }
  },
  effects: { /* see Element Effects below */ },
}
```

#### Image Element

```ts
{
  type: 'image',
  src: './photo.jpg',         // file path, URL, or data URI
  fit: 'cover',              // 'cover' | 'contain' | 'fill' | 'none'
  opacity: 0.8,
  borderRadius: 16,          // rounded corners (raster-precise masking)
  layout: { x: 0, y: 0, width: 1080, height: 600 },
  effects: { /* see Element Effects below */ },

  // Image processing filters (applied via sharp)
  filters: {
    blur: 2,                 // gaussian blur radius
    grayscale: true,         // convert to grayscale
    sepia: true,             // sepia tone via recomb matrix
    brightness: 1.2,         // multiplier (1 = normal)
    contrast: 0.9,           // multiplier (1 = normal)
    saturation: 1.5,         // multiplier (1 = normal)
    hue: 45,                 // degrees rotation
  },
  crop: { focus: 'attention' },  // smart crop: 'entropy' | 'attention' | 'center'
  tint: '@accent',           // color tint (brand token or hex)
  mask: './mask.png',        // alpha mask image
  blendMode: 'multiply',    // composite blend mode
}
```

#### Shape Element

```ts
{
  type: 'shape',
  shape: 'rect',             // 'rect' | 'circle' | 'line' | 'ellipse' | 'polygon' | 'path'
  fill: '@accent',           // fill color, brand token, or gradient (see below)
  stroke: '#ffffff',
  strokeWidth: 2,
  opacity: 0.5,
  borderRadius: 8,
  layout: { x: 100, y: 100, width: 200, height: 200 },
  effects: { /* see Element Effects below */ },

  // Polygon-specific
  points: 6,                 // number of vertices (3=triangle, 5=pentagon, 6=hexagon)
  innerRadius: 0.4,          // 0-1, creates a star shape

  // Path-specific (when shape='path')
  path: 'M10 80 C 40 10, 65 10, 95 80',  // SVG path d attribute
}

// Gradient fill on any shape
{
  type: 'shape',
  shape: 'rect',
  fill: {
    type: 'linear',          // 'linear' | 'radial'
    angle: 90,
    stops: [
      { offset: 0, color: '@primary' },
      { offset: 1, color: '@accent', opacity: 0.8 },
    ],
  },
}
```

#### Container Element

Containers group elements with a layout direction:

```ts
{
  type: 'container',
  direction: 'column',       // 'row' | 'column'
  gap: 16,                   // spacing between children
  layout: { x: 80, y: 200, width: 920 },
  effects: { /* see Element Effects below */ },
  elements: [
    { type: 'text', content: 'Item 1', style: { size: 32 } },
    { type: 'text', content: 'Item 2', style: { size: 32 } },
    { type: 'text', content: 'Item 3', style: { size: 32 } },
  ],
}
```

#### Element Effects

All element types (`text`, `image`, `shape`, `container`) support an `effects` property for visual effects rendered via SVG filters and transforms:

```ts
effects: {
  dropShadow: {
    offsetX: 4, offsetY: 4,
    blur: 8,
    color: '#000000',        // brand token or hex
    spread: 2,               // optional spread radius
  },
  blur: 3,                   // gaussian blur
  blendMode: 'multiply',    // SVG mix-blend-mode
  transform: {
    rotate: 15,              // degrees
    scale: 1.2,              // uniform, or { x: 1.5, y: 0.8 }
    skewX: 10,               // degrees
    skewY: 5,                // degrees
  },
}
```

Available blend modes: `normal`, `multiply`, `screen`, `overlay`, `darken`, `lighten`, `color-dodge`, `color-burn`, `hard-light`, `soft-light`, `difference`, `exclusion`
```

### Positioning

Elements support multiple positioning modes:

```ts
// Absolute pixels
layout: { x: 80, y: 200 }

// Percentage of parent dimensions
layout: { x: '10%', y: '25%', width: '80%' }

// Anchor shortcuts
layout: { anchor: 'center' }           // centered in parent
layout: { anchor: 'bottom-right' }     // bottom-right corner
layout: { anchor: 'top-center' }       // top, horizontally centered

// All 9 anchor positions:
// 'top-left'    'top-center'    'top-right'
// 'center-left' 'center'       'center-right'
// 'bottom-left' 'bottom-center' 'bottom-right'
```

### Backgrounds

Frames support solid colors, gradients, and images:

```ts
// Solid color
background: { color: '@primary' }

// Linear gradient
background: {
  gradient: {
    type: 'linear',
    angle: 135,
    stops: [
      { offset: 0, color: '#1a1a2e' },
      { offset: 1, color: '#e94560', opacity: 0.8 },
    ],
  },
}

// Radial gradient
background: {
  gradient: {
    type: 'radial',
    stops: [
      { offset: 0, color: '@accent' },
      { offset: 1, color: '@primary' },
    ],
  },
}

// Background image
background: {
  image: {
    src: './bg.jpg',
    fit: 'cover',
    opacity: 0.3,
    blur: 10,                // frosted glass effect
    filters: {               // same filters as image elements
      grayscale: true,
      brightness: 0.8,
    },
  },
}

// Color overlay (composited on top of image/color/gradient)
background: {
  image: { src: './bg.jpg', fit: 'cover' },
  overlay: {
    color: '@primary',       // brand token or hex
    opacity: 0.6,            // 0-1
  },
}
```

### ContentSpec

`ContentSpec` is the top-level output from AI content generation — a complete content specification:

```ts
import type { ContentSpec } from 'views'

const spec: ContentSpec = {
  type: 'carousel',
  platform: 'tiktok',
  frames: [
    {
      elements: [/* ... */],
      background: { color: '@primary' },
    },
    // ... more frames
  ],
  caption: 'Post caption with value-driven copy',
  hashtags: ['typescript', 'coding', 'webdev'],
  metadata: { style: 'educational', variant: 0 },
}
```

### Schema Validation

All layout types have Zod schemas for runtime validation (used by AI structured output):

```ts
import {
  textElementSchema,
  imageElementSchema,
  shapeElementSchema,
  layoutElementSchema,
  frameSchema,
  contentSpecSchema,
} from 'views'

// Validate AI output
const parsed = contentSpecSchema.parse(aiResponse)

// Validate a single frame
const frame = frameSchema.parse({
  elements: [{ type: 'text', content: 'Hello' }],
  background: { color: '#000' },
})
```

---

## Templates

Templates provide reusable, slot-based layouts. Instead of positioning elements manually, fill named slots and the template handles positioning.

### Built-in Templates

| Template ID | Platform | Description |
|------------|----------|-------------|
| `tiktok-basic` | TikTok | Full-screen text slides (9:16) |
| `tiktok-devlog` | TikTok | Code-themed devlog layout |
| `twitter-card` | Twitter | Standard card layout (16:9) |
| `youtube-thumbnail` | YouTube | Thumbnail with text overlay (16:9) |
| `instagram-carousel` | Instagram | Square carousel slides (1:1) |
| `instagram-story` | Instagram | Vertical story layout (9:16) |
| `linkedin-carousel` | LinkedIn | Professional carousel (4:5) |

### Using a Template

```ts
import { basicTemplate } from 'views'

// A template defines slots and a baseFrame function
console.log(basicTemplate.id)          // 'tiktok-basic'
console.log(basicTemplate.platform)    // 'tiktok'
console.log(basicTemplate.slots)
// [
//   { name: 'heading', accepts: ['text'] },
//   { name: 'body', accepts: ['text'], required: true },
//   { name: 'footnote', accepts: ['text'] },
// ]

// Build a frame by filling slots
const frame = basicTemplate.baseFrame({
  slotValues: {
    heading: 'Why TypeScript?',
    body: 'Type safety catches bugs before they reach production.',
    footnote: 'Source: State of JS 2024',
  },
  index: 0,  // slide index
  total: 8,  // total slides
})
// frame is a complete Frame with properly positioned elements
```

### Template Registry

```ts
import {
  registerTemplate,
  resolveTemplate,
  listTemplates,
  findTemplates,
} from 'views'

// Register a custom template
registerTemplate(myTemplate)

// Find a template by ID
const template = resolveTemplate('tiktok-basic')

// List all registered template IDs
const all = listTemplates()  // ['tiktok-basic', 'tiktok-devlog', ...]

// Find templates by criteria
const tiktokTemplates = findTemplates({ platform: 'tiktok' })
const basicTemplates = findTemplates({ tags: ['basic'] })
const filtered = findTemplates({ platform: 'instagram', tags: ['carousel'] })
```

### Creating a Custom Template

```ts
import type { Template } from 'views'

const myTemplate: Template = {
  id: 'my-custom-template',
  name: 'My Custom Layout',
  platform: 'tiktok',
  description: 'A custom template with hero image and overlay text',
  tags: ['image', 'overlay', 'custom'],
  dimensions: { width: 1080, height: 1920 },
  slots: [
    { name: 'image', accepts: ['image'], required: true, description: 'Hero background image' },
    { name: 'title', accepts: ['text'], required: true, description: 'Overlay title' },
    { name: 'subtitle', accepts: ['text'], description: 'Optional subtitle' },
  ],
  baseFrame({ slotValues, index, total }) {
    return {
      background: { color: '#000000' },
      elements: [
        // Hero image
        {
          type: 'image' as const,
          src: slotValues.image ?? '',
          fit: 'cover' as const,
          layout: { x: 0, y: 0, width: 1080, height: 1920 },
        },
        // Dark overlay
        {
          type: 'shape' as const,
          shape: 'rect' as const,
          fill: '#000000',
          opacity: 0.5,
          layout: { x: 0, y: 1200, width: 1080, height: 720 },
        },
        // Title text
        {
          type: 'text' as const,
          content: slotValues.title ?? '',
          style: { family: '@heading', size: 56, weight: 'bold' as const, color: '#ffffff' },
          layout: { x: 80, y: 1300, width: 920 },
        },
        // Subtitle
        ...(slotValues.subtitle ? [{
          type: 'text' as const,
          content: slotValues.subtitle,
          style: { family: '@body', size: 36, color: '#ffffff', opacity: 0.8 },
          layout: { x: 80, y: 1420, width: 920 },
        }] : []),
        // Page indicator
        {
          type: 'text' as const,
          content: `${index + 1} / ${total}`,
          style: { family: '@body', size: 24, color: '#ffffff', opacity: 0.4, align: 'right' as const },
          layout: { x: 800, y: 1860, width: 200 },
        },
      ],
    }
  },
}
```

### Rendering with Templates

```ts
import { renderTemplate, renderTemplateToFiles, resolveTemplate } from 'views'

const template = resolveTemplate('tiktok-basic')!

// Render a single frame from slot values
const buffer = await renderTemplate(template, {
  slotValues: { heading: 'Hello', body: 'World' },
  index: 0,
  total: 1,
  brand: myBrand,
})
// buffer is a PNG Buffer

// Render multiple slides to files
const slides = [
  { heading: 'Slide 1', body: 'First slide content' },
  { heading: 'Slide 2', body: 'Second slide content' },
  { heading: 'Slide 3', body: 'Third slide content' },
]

const paths = await renderTemplateToFiles(template, {
  slides: slides.map((s, i) => ({
    slotValues: s,
    index: i,
    total: slides.length,
  })),
  brand: myBrand,
  outputDir: './output',
})
// ['./output/frame-01.png', './output/frame-02.png', './output/frame-03.png']
```

---

## Content Generation

AI-powered content generation creates complete `ContentSpec` with positioned layout elements, captions, and hashtags.

### Using the Content Decorator

```ts
import { createViews, contentActions } from 'views'

const client = createViews({ platform, provider, brand })
  .extend(contentActions)

const content = await client.generateContent({
  topic: '5 tips for better TypeScript code',
  type: 'carousel',          // optional: carousel, story, thumbnail
  style: 'educational',      // optional: educational, devlog, listicle
  frameCount: 8,             // optional: number of frames
  template: 'tiktok-basic',  // optional: template ID
})

// content is a ContentSpec
console.log(content.type)      // 'carousel'
console.log(content.frames)    // Frame[] — each with positioned elements
console.log(content.caption)   // AI-generated post caption
console.log(content.hashtags)  // ['typescript', 'coding', ...]
```

### Using the Raw Action

```ts
import { generateContent } from 'views'

const content = await generateContent(
  {
    platform: tiktok(),
    provider: anthropic({ apiKey: '...' }),
    brand: myBrand,
  },
  {
    topic: 'Docker containers explained',
    type: 'carousel',
    style: 'educational',
    frameCount: 6,
  },
)
```

### What the AI Generates

The AI creates a complete `ContentSpec` with:

- **Frames** with positioned text, shape, and layout elements
- **Brand tokens** (`@primary`, `@heading`, etc.) instead of hardcoded values
- **Platform-aware** sizing and positioning based on dimensions
- **Structured hooks** — Frame 1 is designed to grab attention
- **CTA frames** matching your brand's CTA style
- **Captions** and **hashtags** normalized by the platform

The generated frames use brand tokens so they automatically adapt when you change your brand colors or fonts.

### Multi-variant Generation

Generate multiple content variants at once using the pipeline step:

```ts
import { content } from 'views'

// In a pipeline definition
const contentStep = content({ variants: 3 })
// Generates 3 different content variants for A/B testing
```

---

## Image-to-Template

Extract a reusable template from any screenshot or design image.

### Using the Decorator

```ts
import { createViews, imageTemplateActions, registerTemplate } from 'views'

const client = createViews({ platform, provider, brand })
  .extend(imageTemplateActions)

const result = await client.analyzeImage({
  image: './competitor-post.png',  // path, URL, or Buffer
  platform: 'instagram',          // optional
  hint: 'This is a listicle post', // optional hint
})

// What you get back
console.log(result.confidence)  // 0.85 — how confident the AI is
console.log(result.colors)      // { primary: '#...', background: '#...', text: '#...' }
console.log(result.fonts)       // { heading: 'Montserrat', body: 'Open Sans' }
console.log(result.zones)       // layout zones detected in the image

// The extracted template is ready to use
console.log(result.template.id)     // 'analyzed-1706000000000'
console.log(result.template.slots)  // slots inferred from zones

// Register it for immediate use
registerTemplate(result.template)

// Now create content using the extracted template
const content = await client.generateContent({
  topic: 'My version of this layout',
  template: result.template.id,
})
```

### Using the Raw Action

```ts
import { analyzeImage } from 'views'

const result = await analyzeImage(
  { platform: tiktok(), provider: anthropic({ apiKey: '...' }) },
  { image: Buffer.from(screenshotData), hint: 'carousel slide' },
)
```

### Layout Zones

The analyzer detects content regions with their positions and types:

```ts
type LayoutZone = {
  name: string      // e.g. 'heading', 'body1', 'footer'
  x: number         // pixel position
  y: number
  width: number
  height: number
  content: string   // detected text in the zone
  type: 'heading' | 'body' | 'caption' | 'image' | 'decorative'
}
```

---

## Rendering

### Render a Single Frame

```ts
import { renderFrame } from 'views'
import type { Frame } from 'views'

const frame: Frame = {
  elements: [
    {
      type: 'text',
      content: 'Hello World',
      style: { family: '@heading', size: 64, weight: 'bold', color: '@text', align: 'center' },
      layout: { x: 80, y: 200, width: 920 },
    },
  ],
  background: {
    gradient: {
      type: 'linear',
      angle: 135,
      stops: [
        { offset: 0, color: '@primary' },
        { offset: 1, color: '@accent' },
      ],
    },
  },
}

const buffer = await renderFrame(frame, {
  brand: myBrand,
  dimensions: { width: 1080, height: 1920 },
})
// buffer is a PNG Buffer

await Bun.write('./output.png', buffer)
```

### Render Multiple Frames

```ts
import { renderFrames } from 'views'

const paths = await renderFrames(frames, {
  brand: myBrand,
  dimensions: { width: 1080, height: 1920 },
  outputDir: './output',
})
// ['./output/frame-01.png', './output/frame-02.png', ...]
```

### Frame Post-Processing

Frames support post-processing effects applied after all elements are composited:

```ts
const frame: Frame = {
  elements: [/* ... */],
  background: { color: '#1a1a2e' },
  postProcess: {
    vignette: {
      intensity: 0.6,        // 0-1, how dark the edges get
      radius: 0.4,           // 0-1, how far the vignette extends inward
    },
    colorGrade: {
      brightness: 1.1,       // multiplier
      saturation: 0.9,       // multiplier
      hue: 15,               // degrees rotation
      gamma: 1.2,            // gamma correction
    },
    grain: {
      intensity: 0.3,        // 0-1, strength of film grain overlay
    },
  },
}
```

### How Rendering Works

1. **Token resolution** — `@primary`, `@heading` etc. are resolved to concrete values via `resolveFrame()`
2. **SVG generation** — `buildFrameSvg()` creates SVG with text, shapes, containers, filters, and transforms
3. **Rasterization** — `sharp` converts SVG to PNG at the target dimensions
4. **Layer compositing** — Elements are grouped into SVG layers and raster layers based on blend modes; each group is composited in order
5. **Image processing** — Image elements are loaded and processed through sharp (filters, smart crop, tint, masks, border radius, blend modes)
6. **Background compositing** — Background images are processed separately (blur, filters, opacity) and composited before element layers
7. **Post-processing** — Vignette, color grading, and grain effects are applied to the final composited frame

### Direct SVG Access

```ts
import { resolveFrame, buildFrameSvg } from 'views'

// Resolve brand tokens first
const resolved = resolveFrame(frame, brand, { width: 1080, height: 1920 })

// Get raw SVG string
const svg = buildFrameSvg(resolved.elements, 1080, 1920, resolved.background)

// Use the SVG however you want
await Bun.write('./output.svg', svg)
```

---

## Pipeline System

Pipelines chain steps together with caching, artifacts, and event streaming.

### Defining a Pipeline

```ts
import { defineViews, pipeline, content, render, exportBundle, caption } from 'views'

const config = defineViews({
  platform: tiktok(),
  provider: anthropic({ apiKey: '...' }),
  brand: myBrand,
  pipelines: {
    'create-carousel': pipeline('create-carousel', p => p
      .step(content({ variants: 1 }))
      .step(render({ outputDir: './output' }))
      .step(caption())
      .step(exportBundle())
    ),
  },
})
```

### Running a Pipeline

```ts
import { runPipeline } from 'views'

const run = await runPipeline('create-carousel', config, {
  topic: '5 TypeScript tips',
  type: 'carousel',
  style: 'educational',
})

console.log(run.status)     // 'completed'
console.log(run.artifacts)  // all produced artifacts
```

### Available Steps

| Step | Description |
|------|-------------|
| `content()` | AI content generation → `ContentSpec` |
| `render()` | Render frames to PNG files |
| `caption()` | Generate a caption for the content |
| `exportBundle()` | Bundle everything into a zip/directory |
| `slideshow()` | Legacy slideshow generation |
| `voiceover()` | Generate TTS audio for each slide |
| `score()` | Score content quality with evaluators |

### Caching

Each step generates a cache key from its inputs and configuration. Repeated runs with the same inputs skip execution and return cached artifacts:

```ts
import { listCacheEntries, clearCache, getCacheDir } from 'views'

// See what's cached
const entries = listCacheEntries()

// Clear the cache
clearCache()

// Get cache directory path
const dir = getCacheDir()
```

### Step Context

Steps receive a `StepContext` with access to the full environment:

```ts
import { defineStep } from 'views'
import { z } from 'zod'

const myStep = defineStep({
  id: 'my-step',
  version: '1',
  inputSchema: z.object({ topic: z.string() }),
  outputSchema: z.any(),

  cacheKey: (inputs, config) => `my-step:${inputs.topic}:${config.platform.id}`,

  async run(ctx, inputs) {
    // Access the environment
    ctx.platform    // Platform config
    ctx.provider    // AI provider
    ctx.brand       // BrandPack
    ctx.runId       // unique run ID
    ctx.config      // full ViewsConfig
    ctx.log         // { info, warn, error, debug }

    // Read artifacts from previous steps
    const prev = ctx.getArtifact<ContentSpec>('content')

    // Write an artifact
    return ctx.writeArtifact('my-step.v1', { result: 'data' }, ['./file.png'])

    // Emit events
    ctx.emit({ type: 'my-step:progress', data: { pct: 50 }, timestamp: new Date().toISOString() })
  },
})
```

---

## Plugin System

Plugins extend views.sh with custom templates, steps, element types, CLI commands, and lifecycle hooks.

### Defining a Plugin

```ts
import { definePlugin } from 'views'

const myPlugin = definePlugin({
  id: 'my-plugin',
  name: 'My Plugin',
  version: '1.0.0',

  // Register custom templates
  templates: [myTemplate1, myTemplate2],

  // Register pipeline steps
  steps: [myCustomStep],

  // Register custom element types
  elementTypes: [
    {
      type: 'badge',
      schema: badgeSchema,
      renderSvg: (el, parentWidth, parentHeight) => {
        const { label, color } = el as any
        return `<rect x="10" y="10" width="120" height="30" rx="15" fill="${color}"/>
                <text x="70" y="30" text-anchor="middle" fill="white" font-size="14">${label}</text>`
      },
    },
  ],

  // Register CLI commands
  commands: [
    {
      name: 'my-command',
      description: 'Do something custom',
      args: {
        input: { type: 'string', required: true, description: 'Input value' },
      },
      run: async (args) => {
        console.log('Running with:', args.input)
      },
    },
  ],

  // Lifecycle hooks
  hooks: {
    onRegister: () => console.log('Plugin registered'),
    beforeRender: (frame) => frame,                      // modify frame before render
    afterRender: async (buffer) => buffer,               // modify PNG buffer after render
  },

  // Extend the client
  decorator: (client) => ({
    myCustomAction: async () => { /* ... */ },
  }),
})
```

### Registering Plugins

```ts
import { registerPlugin, getPlugin, listPlugins } from 'views'

registerPlugin(myPlugin)  // idempotent — safe to call multiple times

const p = getPlugin('my-plugin')
const allIds = listPlugins()  // ['my-plugin']
```

### Custom Element Types

Plugins can register new element types that render to SVG:

```ts
import { registerElementType, getElementType, listElementTypes } from 'views'

registerElementType({
  type: 'code-block',
  schema: z.object({
    type: z.literal('code-block'),
    code: z.string(),
    language: z.string(),
  }),
  renderSvg: (el, width, height) => {
    const { code, language } = el as any
    return `<rect x="0" y="0" width="${width}" height="${height}" rx="8" fill="#1e1e1e"/>
            <text x="16" y="30" fill="#d4d4d4" font-family="monospace" font-size="14">${code}</text>`
  },
})

// Check registration
const et = getElementType('code-block')
const types = listElementTypes()  // ['code-block']
```

---

## CLI

### Commands

#### `views create`

Interactive content creation with template selection:

```bash
# Interactive mode (prompts for template and topic)
views create

# With topic
views create "5 TypeScript tips"

# Full options
views create "React hooks" \
  --platform tiktok \
  --template tiktok-basic \
  --style educational \
  --type carousel \
  --frames 8 \
  --output ./my-content

# Preview without rendering
views create "Docker basics" --dry-run

# Machine-readable output
views create "API patterns" --json

# Pipe topic from stdin
echo "Bun.sh tips" | views create
```

#### `views analyze`

Extract templates from images:

```bash
# Analyze a local image
views analyze ./screenshot.png

# With platform targeting
views analyze ./post.jpg --platform instagram

# With a hint for the AI
views analyze ./slide.png --hint "This is a listicle with numbered items"

# JSON output
views analyze ./design.png --json
```

#### `views render`

Render content to images:

```bash
views render --template tiktok-basic --output ./output
```

#### `views run`

Run a pipeline:

```bash
views run create-carousel --topic "5 TypeScript tips"

# Dry run
views run create-carousel --topic "5 TypeScript tips" --dry-run
```

### Configuration File

Create a `views.config.ts` in your project root:

```ts
import { defineViews, pipeline, content, render, caption, exportBundle } from 'views'
import { tiktok } from 'views/platforms'
import { anthropic } from 'views/providers'
import { defineBrand } from 'views'

export default defineViews({
  platform: tiktok(),
  provider: anthropic({ apiKey: process.env.ANTHROPIC_API_KEY }),
  brand: defineBrand({
    voice: 'Technical but approachable',
    tone: 'confident',
    visual: {
      colors: {
        primary: '#0a0a0a',
        accent: '#00ff88',
        background: '#1a1a1a',
        text: '#ffffff',
      },
      fonts: {
        heading: 'Space Grotesk',
        body: 'Inter',
      },
    },
  }),
  pipelines: {
    carousel: pipeline('carousel', p => p
      .step(content())
      .step(render())
      .step(caption())
      .step(exportBundle())
    ),
  },
})
```

---

## API Reference

### Platforms

```ts
import { tiktok } from 'views/platforms'

const platform = tiktok()
platform.id                    // 'tiktok'
platform.name                  // 'TikTok'
platform.formats               // ['video', 'carousel', 'image']
platform.dimensions.carousel   // { width: 1080, height: 1920, aspectRatio: '9:16' }
platform.limits.maxSlides      // 35
platform.limits.maxHashtags    // 5
platform.rules.hookWindow      // 2 (seconds)
platform.normalize?.caption    // fn to trim caption to limit
platform.normalize?.hashtags   // fn to dedupe + trim hashtags
platform.validate(content)     // returns ValidationIssue[]
platform.score(content)        // returns scoring metrics
```

Available platforms: `tiktok`, `instagram`, `youtube`, `linkedin`, `twitter`

### Providers

```ts
import { anthropic } from 'views/providers'
import { mock } from 'views/providers'

// Real provider
const provider = anthropic({ apiKey: '...' })

// Mock provider for testing
const mockProvider = mock({
  type: 'carousel',
  frames: [{ elements: [], background: { color: '#000' } }],
})

// Provider interface
provider.id                   // 'anthropic'
await provider.complete({     // raw text completion
  system: 'You are...',
  messages: [{ role: 'user', content: 'Hello' }],
})
await provider.structured({   // JSON structured output with Zod validation
  schema: myZodSchema,
  system: 'You are...',
  messages: [{ role: 'user', content: 'Generate...' }],
})
```

### Linting and Evaluation

```ts
import { lint, normalize, lintAndNormalize, reviseLoop } from 'views'
import { heuristicEvaluator, llmJudgeEvaluator } from 'views'

// Lint content against platform rules
const issues = lint(content, platform)

// Auto-fix what can be fixed
const fixed = normalize(content, platform)

// Lint + normalize in one call
const { issues, normalized } = lintAndNormalize(content, platform)

// AI-powered revision loop
const revised = await reviseLoop(content, platform, provider, { maxIterations: 3 })

// Evaluate content quality
const score = await heuristicEvaluator.evaluate(content, platform)
const judged = await llmJudgeEvaluator(provider).evaluate(content, platform)
```

### Utilities

```ts
import { hash } from 'views'

// Deterministic hash for cache keys
const key = hash({ topic: 'test', platform: 'tiktok' })
```

---

## Full Example: End-to-End Workflow

```ts
import {
  createViews,
  contentActions,
  renderActions,
  imageTemplateActions,
  defineBrand,
  registerTemplate,
  findTemplates,
} from 'views'
import { tiktok } from 'views/platforms'
import { anthropic } from 'views/providers'

// 1. Define your brand
const brand = defineBrand({
  voice: 'Developer-focused, casual but knowledgeable',
  tone: 'confident',
  taboo: ['guru', 'ninja', 'rockstar'],
  formatting: { emojis: false },
  cta: { style: 'question', defaultAction: 'Follow for daily tips' },
  visual: {
    colors: {
      primary: '#0d1117',
      secondary: '#161b22',
      accent: '#58a6ff',
      background: '#0d1117',
      text: '#f0f6fc',
      textSecondary: '#8b949e',
    },
    fonts: {
      heading: 'JetBrains Mono',
      body: 'Inter',
      caption: 'Inter',
    },
  },
})

// 2. Create the client
const client = createViews({
  platform: tiktok(),
  provider: anthropic({ apiKey: process.env.ANTHROPIC_API_KEY }),
  brand,
})
  .extend(contentActions)
  .extend(renderActions)
  .extend(imageTemplateActions)

// 3. (Optional) Analyze a competitor's post and extract their template
const analysis = await client.analyzeImage({
  image: './competitor-carousel.png',
  hint: 'listicle carousel',
})
registerTemplate(analysis.template)
console.log(`Extracted template with ${analysis.zones.length} zones (${analysis.confidence * 100}% confidence)`)

// 4. Generate content
const content = await client.generateContent({
  topic: 'Why Bun is faster than Node.js',
  type: 'carousel',
  style: 'educational',
  frameCount: 8,
})

console.log(`Generated ${content.frames.length} frames`)
console.log(`Caption: ${content.caption}`)

// 5. Render to PNG
const paths = await client.renderFrames({
  frames: content.frames,
  outputDir: './output/bun-vs-node',
})

for (const path of paths) {
  console.log(`  ${path}`)
}

// 6. Or render a single frame for preview
const preview = await client.renderSingleFrame(content.frames[0]!)
await Bun.write('./preview.png', preview)
```

---

## Development

```bash
# Install dependencies
bun install

# Run all tests
cd packages/core && bun test

# Run specific test files
bun test packages/core/src/layout/layout.test.ts
bun test packages/core/src/brand/brand.test.ts

# Type check
bunx tsc --noEmit
```

### Project Structure

```
packages/
  core/
    src/
      actions/
        content/          # AI content generation
        imageToTemplate/  # Image → template extraction
        slideshow/        # Legacy slideshow generation
        caption/          # Caption generation
        voiceover/        # TTS voiceover
      brand/              # Brand types, defineBrand, token resolution
      client/             # createViews client factory
      decorators/         # Client extension decorators
      layout/             # Layout engine (types, schemas, SVG, resolver, renderer)
      platforms/          # Platform definitions (tiktok, instagram, etc.)
      plugins/            # Plugin system (definePlugin, registry)
      providers/          # AI providers (anthropic, mock)
      renderers/          # Template-based rendering (sharp)
      steps/              # Pipeline steps (content, render, caption, etc.)
      templates/          # Built-in templates
      runner/             # Pipeline runner, caching
      eval/               # Content evaluators
      lint/               # Content linting + normalization
      utils/              # Shared utilities
  cli/
    src/
      commands/
        create.ts         # Interactive content creation
        analyze.ts        # Image-to-template CLI
```
