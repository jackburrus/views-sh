import type { Platform } from './types.ts'

export const twitter = (): Platform => ({
  id: 'twitter',
  version: '1.0.0',
  name: 'Twitter / X',
  formats: ['image', 'text', 'video'],
  dimensions: {
    video: { width: 1920, height: 1080, aspectRatio: '16:9' },
    carousel: { width: 1600, height: 900, aspectRatio: '16:9' },
    image: { width: 1600, height: 900, aspectRatio: '16:9' },
    text: { width: 0, height: 0, aspectRatio: 'n/a' },
  },
  limits: {
    maxDuration: 140,
    maxCaptionLength: 280,
    maxHashtags: 3,
  },
  rules: {
    hookWindow: 1,
    hashtagStrategy: '1-2 relevant tags, less is more',
    postingTimes: ['9am', '12pm', '5pm'],
  },
  export: {
    format: 'png',
  },

  normalize: {
    caption: (c) => c.slice(0, 280),
    hashtags: (tags) => [...new Set(tags)].slice(0, 3),
  },

  validate: (content) => {
    const issues: Array<{ level: 'error' | 'warning'; message: string; field: string }> = []
    if (content.caption && content.caption.length > 280)
      issues.push({ level: 'error', message: 'Caption exceeds 280 chars', field: 'caption' })
    return issues
  },
})
