export type { Template, TemplateSlot } from './types.ts'
export { registerTemplate, resolveTemplate, listTemplates, getTemplates, registerTemplates, findTemplates } from './registry.ts'

// Built-in templates
export { basicTemplate, devlogTemplate } from './tiktok/index.ts'
export { linkedinCarouselTemplate } from './linkedin/index.ts'
export { instagramCarouselTemplate, instagramStoryTemplate } from './instagram/index.ts'
export { youtubeThumbnailTemplate } from './youtube/index.ts'
export { twitterCardTemplate } from './twitter/index.ts'

// Auto-register all built-in templates
import { registerTemplates } from './registry.ts'
import { basicTemplate, devlogTemplate } from './tiktok/index.ts'
import { linkedinCarouselTemplate } from './linkedin/index.ts'
import { instagramCarouselTemplate, instagramStoryTemplate } from './instagram/index.ts'
import { youtubeThumbnailTemplate } from './youtube/index.ts'
import { twitterCardTemplate } from './twitter/index.ts'

registerTemplates([
  basicTemplate,
  devlogTemplate,
  linkedinCarouselTemplate,
  instagramCarouselTemplate,
  instagramStoryTemplate,
  youtubeThumbnailTemplate,
  twitterCardTemplate,
])
