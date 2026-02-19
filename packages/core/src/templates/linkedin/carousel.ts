import type { Template } from '../types.ts'

export const linkedinCarouselTemplate: Template = {
  id: 'linkedin-carousel',
  name: 'LinkedIn Carousel',
  platform: 'linkedin',
  description: 'Professional white-background carousel with top accent bar',
  tags: ['text', 'carousel', 'professional'],
  dimensions: { width: 1080, height: 1080 },
  slots: [
    { name: 'heading', accepts: ['text'], description: 'Slide heading' },
    { name: 'body', accepts: ['text'], required: true, description: 'Body text' },
  ],
  baseFrame({ slotValues, index, total }) {
    return {
      background: { color: '#ffffff' },
      elements: [
        // Top accent bar
        {
          type: 'shape' as const,
          shape: 'rect' as const,
          fill: '@primary',
          layout: { x: 0, y: 0, width: 1080, height: 8 },
        },
        // Heading
        ...(slotValues.heading ? [
          {
            type: 'text' as const,
            content: slotValues.heading,
            style: { family: '@heading', size: 52, weight: 'bold' as const, color: '#1a1a2e' },
            layout: { x: 100, y: 200, width: 880 },
          },
          // Underline accent
          {
            type: 'shape' as const,
            shape: 'rect' as const,
            fill: '@primary',
            layout: { x: 100, y: 290, width: 80, height: 4 },
          },
        ] : []),
        // Body
        {
          type: 'text' as const,
          content: slotValues.body ?? '',
          style: { family: '@body', size: 36, color: '#1a1a2e', opacity: 0.8 },
          layout: { x: 100, y: slotValues.heading ? 330 : 200, width: 880 },
        },
        // Slide number
        {
          type: 'text' as const,
          content: `${index + 1} / ${total}`,
          style: { family: '@body', size: 28, color: '#1a1a2e', opacity: 0.3 },
          layout: { x: 100, y: 1020, width: 200 },
        },
      ],
    }
  },
}
