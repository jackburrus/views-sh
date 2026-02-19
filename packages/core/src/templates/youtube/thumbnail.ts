import type { Template } from '../types.ts'

export const youtubeThumbnailTemplate: Template = {
  id: 'youtube-thumbnail',
  name: 'YouTube Thumbnail',
  platform: 'youtube',
  description: 'High-contrast thumbnail with gradient background and bold text',
  tags: ['text', 'thumbnail', 'bold'],
  dimensions: { width: 1920, height: 1080 },
  slots: [
    { name: 'heading', accepts: ['text'], required: true, description: 'Big bold heading' },
    { name: 'body', accepts: ['text'], description: 'Subtitle text' },
  ],
  baseFrame({ slotValues }) {
    return {
      background: {
        gradient: {
          type: 'linear' as const,
          angle: 135,
          stops: [
            { offset: 0, color: '@primary' },
            { offset: 1, color: '@accent', opacity: 0.8 },
          ],
        },
      },
      elements: [
        // Dark overlay for readability
        {
          type: 'shape' as const,
          shape: 'rect' as const,
          fill: '#000000',
          opacity: 0.3,
          layout: { x: 0, y: 0, width: 1920, height: 1080 },
        },
        // Heading — big and bold, centered
        ...(slotValues.heading ? [{
          type: 'text' as const,
          content: slotValues.heading.toUpperCase(),
          style: { family: '@heading', size: 96, weight: 'bold' as const, color: '#ffffff', align: 'center' as const },
          layout: { x: 80, y: 380, width: 1760 },
        }] : []),
        // Subtitle
        ...(slotValues.body && !slotValues.heading ? [{
          type: 'text' as const,
          content: slotValues.body,
          style: { family: '@heading', size: 48, color: '#ffffff', align: 'center' as const, opacity: 0.9 },
          layout: { x: 80, y: 540, width: 1760 },
        }] : []),
        // Bottom accent bar
        {
          type: 'shape' as const,
          shape: 'rect' as const,
          fill: '@accent',
          layout: { x: 0, y: 1072, width: 1920, height: 8 },
        },
      ],
    }
  },
}
