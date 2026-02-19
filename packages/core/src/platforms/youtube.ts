import type { Platform } from './types.ts'

export const youtube = (): Platform => ({
  id: 'youtube',
  version: '1.0.0',
  name: 'YouTube',
  formats: ['video'],
  dimensions: {
    video: { width: 1920, height: 1080, aspectRatio: '16:9' },
    carousel: { width: 1920, height: 1080, aspectRatio: '16:9' },
    image: { width: 1280, height: 720, aspectRatio: '16:9' },
    text: { width: 0, height: 0, aspectRatio: 'n/a' },
  },
  limits: {
    maxDuration: 43200,
    maxCaptionLength: 5000,
    maxHashtags: 15,
  },
  rules: {
    hookWindow: 5,
    optimalDuration: [480, 900],
    hashtagStrategy: '3-5 relevant tags',
    postingTimes: ['2pm', '5pm'],
  },
  export: {
    format: 'mp4',
    codec: 'h264',
    fps: 30,
    quality: 95,
  },
})
