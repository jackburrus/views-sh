import type { PromptPack } from '../types.ts'
import type { Platform } from '../../platforms/types.ts'
import type { BrandPack } from '../../brand/types.ts'

export type CaptionPromptContext = {
  platform: Platform
  brand: BrandPack
  topic: string
  slides?: Array<{ heading?: string; body: string }>
  hookText?: string
}

export const captionPrompt: PromptPack<CaptionPromptContext> = {
  id: 'caption',
  version: '1.0.0',

  render: (ctx) => {
    const maxLen = ctx.platform.limits.maxCaptionLength ?? 2000
    const maxHashtags = ctx.platform.limits.maxHashtags ?? 5

    const slideSummary = ctx.slides
      ? ctx.slides.map((s, i) => `Slide ${i + 1}: ${s.heading ?? ''} — ${s.body}`).join('\n')
      : ''

    return {
      system: `You are an expert ${ctx.platform.name} caption writer.

Platform constraints:
- Max caption length: ${maxLen} characters
- Max hashtags: ${maxHashtags}
${ctx.platform.rules.hashtagStrategy ? `- Hashtag strategy: ${ctx.platform.rules.hashtagStrategy}` : ''}

Brand voice: ${ctx.brand.voice}
Tone: ${ctx.brand.tone}
${ctx.brand.taboo?.length ? `NEVER use these words/phrases: ${ctx.brand.taboo.join(', ')}` : ''}
${ctx.brand.formatting?.emojis === false ? 'Do NOT use emojis.' : ''}
CTA style: ${ctx.brand.cta?.style ?? 'soft'}
${ctx.brand.cta?.defaultAction ? `Default CTA: ${ctx.brand.cta.defaultAction}` : ''}

Write a caption that complements the slideshow content without repeating it. The caption should:
1. Open with a hook that makes people stop scrolling
2. Add context or a personal angle not covered in the slides
3. End with a CTA matching the brand style
4. Include relevant hashtags (${maxHashtags} max)

Respond with ONLY valid JSON:
{
  "caption": "The full caption text",
  "hashtags": ["tag1", "tag2"]
}`,

      messages: [
        {
          role: 'user',
          content: [
            `Topic: ${ctx.topic}`,
            ctx.hookText ? `Hook: ${ctx.hookText}` : '',
            slideSummary ? `\nSlide content:\n${slideSummary}` : '',
          ].filter(Boolean).join('\n'),
        },
      ],
    }
  },

  evalRubric: `
    - Hook quality: Does the caption open with something that stops the scroll? (1-10)
    - Complementary: Does it add value beyond the slides? (1-10)
    - Brand alignment: Does the voice match the brand pack? (1-10)
    - CTA effectiveness: Does it drive the desired action? (1-10)
    - Hashtag relevance: Are the hashtags well-chosen? (1-10)
    - Length: Is it within limits and appropriately concise? (1-10)
  `,
}
