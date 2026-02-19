import type { Platform } from './types.ts'

export const instagram = (): Platform => ({
  id: 'instagram',
  version: '1.0.0',
  name: 'Instagram',
  formats: ['image', 'carousel', 'video'],
  dimensions: {
    video: { width: 1080, height: 1920, aspectRatio: '9:16' },
    carousel: { width: 1080, height: 1350, aspectRatio: '4:5' },
    image: { width: 1080, height: 1080, aspectRatio: '1:1' },
    text: { width: 0, height: 0, aspectRatio: 'n/a' },
  },
  limits: {
    maxDuration: 90,
    maxSlides: 10,
    maxCaptionLength: 2200,
    maxHashtags: 30,
  },
  rules: {
    hookWindow: 3,
    optimalDuration: [15, 60],
    hashtagStrategy: 'mix of niche and broad, 20-30 tags',
    postingTimes: ['9am', '12pm', '5pm'],
  },
  export: {
    format: 'jpg',
    quality: 95,
  },

  normalize: {
    caption: (c) => c.slice(0, 2200),
    hashtags: (tags) => [...new Set(tags)].slice(0, 30),
    slideCount: (n) => Math.min(n, 10),
  },

  validate: (content) => {
    const issues: Array<{ level: 'error' | 'warning'; message: string; field: string }> = []
    if (content.caption && content.caption.length > 2200)
      issues.push({ level: 'error', message: 'Caption exceeds 2200 chars', field: 'caption' })
    if (content.hashtags && content.hashtags.length > 30)
      issues.push({ level: 'warning', message: 'More than 30 hashtags', field: 'hashtags' })
    if (content.slides && content.slides.length > 10)
      issues.push({ level: 'error', message: 'Exceeds 10 slide limit', field: 'slides' })
    return issues
  },
})
