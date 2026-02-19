import type { Template } from '../types.ts'

export const twitterCardTemplate: Template = {
  id: 'twitter-card',
  name: 'Twitter / X Card',
  platform: 'twitter',
  description: 'Dark mode Twitter card with accent colors',
  tags: ['text', 'card', 'social'],
  dimensions: { width: 1600, height: 900 },
  slots: [
    { name: 'heading', accepts: ['text'], description: 'Card heading' },
    { name: 'body', accepts: ['text'], required: true, description: 'Card body text' },
    { name: 'footnote', accepts: ['text'], description: 'Small footnote' },
  ],
  baseFrame({ slotValues, index, total }) {
    return {
      background: { color: '#15202b' },
      elements: [
        // Top border accent
        {
          type: 'shape' as const,
          shape: 'rect' as const,
          fill: '@accent',
          layout: { x: 0, y: 0, width: 1600, height: 4 },
        },
        // Heading
        ...(slotValues.heading ? [{
          type: 'text' as const,
          content: slotValues.heading,
          style: { family: '@heading', size: 52, weight: 'bold' as const, color: '#e7e9ea' },
          layout: { x: 80, y: 160, width: 1440 },
        }] : []),
        // Body
        {
          type: 'text' as const,
          content: slotValues.body ?? '',
          style: { family: '@body', size: 36, color: '#e7e9ea', opacity: 0.85 },
          layout: { x: 80, y: slotValues.heading ? 260 : 160, width: 1440 },
        },
        // Footnote
        ...(slotValues.footnote ? [{
          type: 'text' as const,
          content: slotValues.footnote,
          style: { family: '@body', size: 26, color: '#71767b' },
          layout: { x: 80, y: 820, width: 1440 },
        }] : []),
        // Slide counter
        ...(total > 1 ? [{
          type: 'text' as const,
          content: `${index + 1}/${total}`,
          style: { family: '@body', size: 24, color: '#71767b', align: 'right' as const },
          layout: { x: 1320, y: 860, width: 200 },
        }] : []),
      ],
    }
  },
}
