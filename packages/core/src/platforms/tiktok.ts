import type { Platform } from './types.ts'

export const tiktok = (): Platform => ({
  id: 'tiktok',
  version: '1.0.0',
  name: 'TikTok',
  formats: ['video', 'carousel', 'image'],
  dimensions: {
    video: { width: 1080, height: 1920, aspectRatio: '9:16' },
    carousel: { width: 1080, height: 1920, aspectRatio: '9:16' },
    image: { width: 1080, height: 1920, aspectRatio: '9:16' },
    text: { width: 0, height: 0, aspectRatio: 'n/a' },
  },
  limits: {
    maxDuration: 600,
    maxSlides: 35,
    maxCaptionLength: 4000,
    maxHashtags: 5,
  },
  rules: {
    hookWindow: 2,
    optimalDuration: [15, 60],
    textPlacement: { safeZone: { top: 150, bottom: 300 } },
    hashtagStrategy: 'niche-first, 3-5 tags, mix broad+specific',
    postingTimes: ['7am', '12pm', '7pm'],
  },
  export: {
    format: 'mp4',
    codec: 'h264',
    fps: 30,
    quality: 90,
  },

  normalize: {
    caption: (c) => c.slice(0, 4000),
    hashtags: (tags) => [...new Set(tags)].slice(0, 5),
    slideCount: (n) => Math.min(n, 35),
  },

  validate: (content) => {
    const issues: Array<{ level: 'error' | 'warning'; message: string; field: string }> = []
    if (content.caption && content.caption.length > 4000)
      issues.push({ level: 'error', message: 'Caption exceeds 4000 chars', field: 'caption' })
    if (content.hashtags && content.hashtags.length > 5)
      issues.push({ level: 'warning', message: 'More than 5 hashtags', field: 'hashtags' })
    if (content.slides && content.slides.length > 35)
      issues.push({ level: 'error', message: 'Exceeds 35 slide limit', field: 'slides' })
    if (content.duration && content.duration > 600)
      issues.push({ level: 'error', message: 'Exceeds 600s duration limit', field: 'duration' })
    return issues
  },

  score: (content) => {
    const scores: Array<{ metric: string; score: number; max: number; note?: string }> = []
    if (content.hookText) {
      const hookLen = content.hookText.length
      scores.push({
        metric: 'hook-brevity',
        score: hookLen < 50 ? 10 : hookLen < 80 ? 7 : 4,
        max: 10,
        note: `Hook is ${hookLen} chars`,
      })
    }
    if (content.slides) {
      const count = content.slides.length
      scores.push({
        metric: 'slide-count',
        score: count >= 5 && count <= 12 ? 10 : count < 5 ? 5 : 7,
        max: 10,
        note: `${count} slides`,
      })
    }
    return scores
  },
})
