import type { Platform } from './types.ts'

export const linkedin = (): Platform => ({
  id: 'linkedin',
  version: '1.0.0',
  name: 'LinkedIn',
  formats: ['carousel', 'image', 'text'],
  dimensions: {
    video: { width: 1920, height: 1080, aspectRatio: '16:9' },
    carousel: { width: 1080, height: 1350, aspectRatio: '4:5' },
    image: { width: 1200, height: 627, aspectRatio: '1.91:1' },
    text: { width: 0, height: 0, aspectRatio: 'n/a' },
  },
  limits: {
    maxSlides: 20,
    maxCaptionLength: 3000,
    maxHashtags: 5,
  },
  rules: {
    hookWindow: 3,
    hashtagStrategy: '3-5 industry-specific tags',
    postingTimes: ['8am', '12pm', '5pm'],
  },
  export: {
    format: 'pdf',
  },

  normalize: {
    caption: (c) => c.slice(0, 3000),
    hashtags: (tags) => [...new Set(tags)].slice(0, 5),
    slideCount: (n) => Math.min(n, 20),
  },

  validate: (content) => {
    const issues: Array<{ level: 'error' | 'warning'; message: string; field: string }> = []
    if (content.caption && content.caption.length > 3000)
      issues.push({ level: 'error', message: 'Caption exceeds 3000 chars', field: 'caption' })
    if (content.slides && content.slides.length > 20)
      issues.push({ level: 'error', message: 'Exceeds 20 slide limit', field: 'slides' })
    return issues
  },
})
