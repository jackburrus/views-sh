import type { Template } from '../types.ts'

export const basicTemplate: Template = {
  id: 'tiktok-basic',
  name: 'TikTok Basic',
  platform: 'tiktok',
  description: 'Full-screen text slides optimized for TikTok 9:16',
  tags: ['text', 'carousel', 'basic'],
  dimensions: { width: 1080, height: 1920 },
  slots: [
    { name: 'heading', accepts: ['text'], description: 'Slide heading' },
    { name: 'body', accepts: ['text'], required: true, description: 'Main text content' },
    { name: 'footnote', accepts: ['text'], description: 'Small footnote text' },
  ],
  baseFrame({ slotValues, index, total }) {
    return {
      background: { color: '@primary' },
      elements: [
        // Heading
        ...(slotValues.heading ? [{
          type: 'text' as const,
          content: slotValues.heading,
          style: { family: '@heading', size: 64, weight: 'bold' as const, color: '@text', align: 'center' as const },
          layout: { x: 80, y: 250, width: 920 },
        }] : []),
        // Body
        {
          type: 'text' as const,
          content: slotValues.body ?? '',
          style: { family: '@body', size: 42, color: '@text', align: 'center' as const, opacity: 0.9 },
          layout: { x: 80, y: slotValues.heading ? 400 : 300, width: 920 },
        },
        // Footnote
        ...(slotValues.footnote ? [{
          type: 'text' as const,
          content: slotValues.footnote,
          style: { family: '@body', size: 28, color: '@text', align: 'center' as const, opacity: 0.6 },
          layout: { x: 80, y: 1600, width: 920 },
        }] : []),
        // Slide counter
        {
          type: 'text' as const,
          content: `${index + 1}/${total}`,
          style: { family: '@body', size: 24, color: '@text', align: 'right' as const, opacity: 0.4 },
          layout: { x: 800, y: 1860, width: 200 },
        },
      ],
    }
  },
}
