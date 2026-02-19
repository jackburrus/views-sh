import type { Template } from '../types.ts'

export const instagramCarouselTemplate: Template = {
  id: 'instagram-carousel',
  name: 'Instagram Carousel',
  platform: 'instagram',
  description: 'Left-aligned carousel slides with accent stripe',
  tags: ['text', 'carousel', 'social'],
  dimensions: { width: 1080, height: 1080 },
  slots: [
    { name: 'heading', accepts: ['text'], description: 'Slide heading' },
    { name: 'body', accepts: ['text'], required: true, description: 'Body text' },
    { name: 'footnote', accepts: ['text'], description: 'Footnote text' },
  ],
  baseFrame({ slotValues, index, total }) {
    return {
      background: { color: '@primary' },
      elements: [
        // Left accent stripe
        {
          type: 'shape' as const,
          shape: 'rect' as const,
          fill: '@accent',
          layout: { x: 0, y: 0, width: 6, height: 1080 },
        },
        // Slide number
        {
          type: 'text' as const,
          content: `${index + 1}/${total}`,
          style: { family: '@body', size: 28, color: '@text', align: 'right' as const, opacity: 0.4 },
          layout: { x: 790, y: 80, width: 200 },
        },
        // Heading
        ...(slotValues.heading ? [
          {
            type: 'text' as const,
            content: slotValues.heading,
            style: { family: '@heading', size: 54, weight: 'bold' as const, color: '@text' },
            layout: { x: 90, y: 180, width: 900 },
          },
          // Accent underline
          {
            type: 'shape' as const,
            shape: 'rect' as const,
            fill: '@accent',
            borderRadius: 2,
            layout: { x: 90, y: 270, width: 60, height: 4 },
          },
        ] : []),
        // Body
        {
          type: 'text' as const,
          content: slotValues.body ?? '',
          style: { family: '@body', size: 38, color: '@text', opacity: 0.85 },
          layout: { x: 90, y: slotValues.heading ? 310 : 180, width: 900 },
        },
        // Footnote
        ...(slotValues.footnote ? [{
          type: 'text' as const,
          content: slotValues.footnote,
          style: { family: '@body', size: 26, color: '@text', opacity: 0.5 },
          layout: { x: 90, y: 1000, width: 900 },
        }] : []),
        // Swipe indicator
        ...(index < total - 1 ? [{
          type: 'text' as const,
          content: '>',
          style: { family: '@body', size: 36, color: '@text', align: 'center' as const, opacity: 0.3 },
          layout: { x: 1020, y: 520, width: 40 },
        }] : []),
      ],
    }
  },
}
