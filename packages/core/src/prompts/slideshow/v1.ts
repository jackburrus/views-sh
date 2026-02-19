import type { PromptPack } from '../types.ts'
import type { Platform } from '../../platforms/types.ts'
import type { BrandPack } from '../../brand/types.ts'

export type SlideshowPromptContext = {
  platform: Platform
  brand: BrandPack
  topic: string
  style?: string
  slideCount?: number
}

export const slideshowPrompt: PromptPack<SlideshowPromptContext> = {
  id: 'slideshow',
  version: '1.0.0',

  render: (ctx) => {
    const slideCount = ctx.slideCount ?? ctx.platform.limits.maxSlides ?? 8
    const effectiveSlideCount = Math.min(slideCount, ctx.platform.limits.maxSlides ?? slideCount)
    const style = ctx.style ?? 'educational'

    return {
      system: `You are an expert ${ctx.platform.name} content creator specializing in carousel slideshows.

Platform constraints:
- Dimensions: ${ctx.platform.dimensions.carousel.width}x${ctx.platform.dimensions.carousel.height} (${ctx.platform.dimensions.carousel.aspectRatio})
- Max slides: ${ctx.platform.limits.maxSlides ?? 'unlimited'}
${ctx.platform.rules.hookWindow ? `- Hook window: ${ctx.platform.rules.hookWindow}s — the first slide MUST grab attention immediately` : ''}
${ctx.platform.rules.textPlacement?.safeZone ? `- Text safe zone: top ${ctx.platform.rules.textPlacement.safeZone.top}px, bottom ${ctx.platform.rules.textPlacement.safeZone.bottom}px (keep text within these bounds)` : ''}
${ctx.platform.rules.hashtagStrategy ? `- Hashtag strategy: ${ctx.platform.rules.hashtagStrategy}` : ''}

Brand voice: ${ctx.brand.voice}
Tone: ${ctx.brand.tone}
${ctx.brand.taboo?.length ? `NEVER use these words/phrases: ${ctx.brand.taboo.join(', ')}` : ''}
${ctx.brand.formatting?.emojis === false ? 'Do NOT use emojis in any text.' : ''}
${ctx.brand.formatting?.maxSentenceLength ? `Max sentence length: ${ctx.brand.formatting.maxSentenceLength} words` : ''}
CTA style: ${ctx.brand.cta?.style ?? 'soft'}
${ctx.brand.cta?.defaultAction ? `Default CTA: ${ctx.brand.cta.defaultAction}` : ''}

Generate a ${effectiveSlideCount}-slide ${style} slideshow.

Respond with ONLY valid JSON in this exact format:
{
  "hookText": "The attention-grabbing first line (shown on slide 1)",
  "slides": [
    {
      "heading": "Short heading for this slide",
      "body": "Main content text for this slide. Keep it concise and punchy.",
      "footnote": "Optional small text at bottom"
    }
  ],
  "caption": "A compelling caption for the post",
  "hashtags": ["tag1", "tag2"],
  "style": "${style}"
}

Rules:
- Slide 1 is the hook. It must create curiosity or urgency. Keep the heading short and provocative.
- Each subsequent slide should deliver ONE distinct insight or point.
- The final slide should be a CTA matching the brand's CTA style.
- Every slide's text must fit within the safe zone dimensions.
- Keep text concise — this is a visual medium, not a blog post.
- Caption should complement the slides, not repeat them.`,

      messages: [
        { role: 'user', content: `Create a slideshow about: ${ctx.topic}` },
      ],
    }
  },

  evalRubric: `
    - Hook quality: Does slide 1 create curiosity or urgency? (1-10)
    - Value density: Does each slide deliver a distinct insight? (1-10)
    - Brand alignment: Does the voice match the brand pack? (1-10)
    - CTA effectiveness: Is the final slide actionable? (1-10)
    - Platform fit: Does it respect dimensions and safe zones? (1-10)
    - Brevity: Is the text concise enough for a visual medium? (1-10)
  `,
}
