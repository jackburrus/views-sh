import type { Template } from '../types.ts'

export const instagramStoryTemplate: Template = {
  id: 'instagram-story',
  name: 'Instagram Story',
  platform: 'instagram',
  description: 'Gradient-background story with centered text and progress dots',
  tags: ['text', 'story', 'social'],
  dimensions: { width: 1080, height: 1920 },
  slots: [
    { name: 'heading', accepts: ['text'], description: 'Story heading' },
    { name: 'body', accepts: ['text'], required: true, description: 'Story body text' },
    { name: 'footnote', accepts: ['text'], description: 'Footnote text' },
  ],
  baseFrame({ slotValues, index, total }) {
    // Progress dots
    const dotSpacing = 20
    const dotsWidth = (total - 1) * dotSpacing
    const dotStartX = 540 - dotsWidth / 2
    const dotElements = Array.from({ length: total }, (_, i) => ({
      type: 'shape' as const,
      shape: 'circle' as const,
      fill: i === index ? '@accent' : '@text',
      opacity: i === index ? 1 : 0.3,
      layout: { x: dotStartX + i * dotSpacing - 4, y: 1856, width: 8, height: 8 },
    }))

    return {
      background: {
        gradient: {
          type: 'linear' as const,
          angle: 135,
          stops: [
            { offset: 0, color: '@primary' },
            { offset: 1, color: '@secondary' },
          ],
        },
      },
      elements: [
        // Heading
        ...(slotValues.heading ? [{
          type: 'text' as const,
          content: slotValues.heading,
          style: { family: '@heading', size: 58, weight: 'bold' as const, color: '@text', align: 'center' as const },
          layout: { x: 80, y: 300, width: 920 },
        }] : []),
        // Accent divider
        {
          type: 'shape' as const,
          shape: 'rect' as const,
          fill: '@accent',
          borderRadius: 2,
          layout: { x: 500, y: slotValues.heading ? 420 : 340, width: 80, height: 4 },
        },
        // Body
        {
          type: 'text' as const,
          content: slotValues.body ?? '',
          style: { family: '@body', size: 40, color: '@text', align: 'center' as const, opacity: 0.9 },
          layout: { x: 80, y: slotValues.heading ? 470 : 390, width: 920 },
        },
        // Footnote
        ...(slotValues.footnote ? [{
          type: 'text' as const,
          content: slotValues.footnote,
          style: { family: '@body', size: 28, color: '@text', align: 'center' as const, opacity: 0.5 },
          layout: { x: 80, y: 1580, width: 920 },
        }] : []),
        // Progress dots
        ...dotElements,
      ],
    }
  },
}
