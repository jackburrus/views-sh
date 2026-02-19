import type { Template } from '../types.ts'

export const devlogTemplate: Template = {
  id: 'tiktok-devlog',
  name: 'TikTok Devlog',
  platform: 'tiktok',
  description: 'Terminal/code-style devlog slides for TikTok',
  tags: ['text', 'carousel', 'devlog', 'code'],
  dimensions: { width: 1080, height: 1920 },
  slots: [
    { name: 'heading', accepts: ['text'], description: 'Command-style heading' },
    { name: 'body', accepts: ['text'], required: true, description: 'Code-block body text' },
    { name: 'footnote', accepts: ['text'], description: 'Comment-style footnote' },
  ],
  baseFrame({ slotValues, index, total }) {
    return {
      background: { color: '#0d1117' },
      elements: [
        // Top accent bar
        {
          type: 'shape' as const,
          shape: 'rect' as const,
          fill: '@accent',
          layout: { x: 0, y: 0, width: 1080, height: 4 },
        },
        // Terminal dots
        {
          type: 'shape' as const,
          shape: 'circle' as const,
          fill: '#ff5f56',
          layout: { x: 84, y: 32, width: 16, height: 16 },
        },
        {
          type: 'shape' as const,
          shape: 'circle' as const,
          fill: '#ffbd2e',
          layout: { x: 110, y: 32, width: 16, height: 16 },
        },
        {
          type: 'shape' as const,
          shape: 'circle' as const,
          fill: '#27c93f',
          layout: { x: 136, y: 32, width: 16, height: 16 },
        },
        // Heading with prompt prefix
        ...(slotValues.heading ? [{
          type: 'text' as const,
          content: `$ ${slotValues.heading}`,
          style: { family: '@body', size: 56, weight: 'bold' as const, color: '#e6edf3' },
          layout: { x: 80, y: 180, width: 920 },
        }] : []),
        // Code block background
        {
          type: 'shape' as const,
          shape: 'rect' as const,
          fill: '#161b22',
          borderRadius: 8,
          layout: { x: 60, y: slotValues.heading ? 270 : 180, width: 960, height: 600 },
        },
        // Body text
        {
          type: 'text' as const,
          content: slotValues.body ?? '',
          style: { family: '@body', size: 38, color: '#e6edf3' },
          layout: { x: 80, y: slotValues.heading ? 300 : 210, width: 920 },
        },
        // Footnote as comment
        ...(slotValues.footnote ? [{
          type: 'text' as const,
          content: `// ${slotValues.footnote}`,
          style: { family: '@body', size: 28, color: '#8b949e' },
          layout: { x: 80, y: 1600, width: 920 },
        }] : []),
        // Slide counter
        {
          type: 'text' as const,
          content: `[${index + 1}/${total}]`,
          style: { family: '@body', size: 24, color: '#8b949e', align: 'right' as const },
          layout: { x: 800, y: 1860, width: 200 },
        },
      ],
    }
  },
}
