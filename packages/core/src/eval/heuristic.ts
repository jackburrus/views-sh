import type { Evaluator, ScoreResult } from './types.ts'

/**
 * Fast heuristic evaluator — no AI calls.
 * Scores content on structural/mechanical quality signals.
 */
export const heuristicEvaluator: Evaluator = {
  id: 'heuristic',

  async evaluate(content: unknown, ctx) {
    const c = content as Record<string, unknown>
    const scores: ScoreResult[] = []

    // Hook quality — brevity correlates with engagement
    if (c.hookText && typeof c.hookText === 'string') {
      const len = c.hookText.length
      scores.push({
        metric: 'hook-brevity',
        score: len < 50 ? 10 : len < 80 ? 7 : len < 120 ? 4 : 2,
        max: 10,
        note: `${len} chars${len < 50 ? ' (great)' : len < 80 ? ' (good)' : ' (too long)'}`,
      })

      // Hook should contain a question or strong statement
      const hasQuestion = c.hookText.includes('?')
      const hasNumber = /\d/.test(c.hookText)
      const hookStrength = (hasQuestion ? 3 : 0) + (hasNumber ? 3 : 0) + (len < 60 ? 4 : 2)
      scores.push({
        metric: 'hook-strength',
        score: Math.min(hookStrength, 10),
        max: 10,
        note: [hasQuestion && 'has question', hasNumber && 'has number'].filter(Boolean).join(', ') || 'plain statement',
      })
    }

    // Slide count — sweet spot is platform-dependent
    if (Array.isArray(c.slides)) {
      const count = c.slides.length
      const maxSlides = ctx.platform.limits.maxSlides ?? 20
      const sweetMin = Math.max(5, Math.floor(maxSlides * 0.2))
      const sweetMax = Math.min(12, Math.floor(maxSlides * 0.5))
      const inSweetSpot = count >= sweetMin && count <= sweetMax

      scores.push({
        metric: 'slide-count',
        score: inSweetSpot ? 10 : count < sweetMin ? 5 : 7,
        max: 10,
        note: `${count} slides (sweet spot: ${sweetMin}-${sweetMax})`,
      })

      // Slide text density — each slide should have meaningful content
      const slides = c.slides as Array<Record<string, unknown>>
      const avgBodyLen = slides.reduce((sum, s) => sum + (typeof s.body === 'string' ? s.body.length : 0), 0) / Math.max(count, 1)
      scores.push({
        metric: 'slide-density',
        score: avgBodyLen > 20 && avgBodyLen < 200 ? 10 : avgBodyLen <= 20 ? 4 : 6,
        max: 10,
        note: `avg ${Math.round(avgBodyLen)} chars/slide`,
      })

      // Every slide should have a heading
      const withHeadings = slides.filter(s => s.heading && typeof s.heading === 'string' && s.heading.length > 0).length
      scores.push({
        metric: 'slide-headings',
        score: Math.round((withHeadings / Math.max(count, 1)) * 10),
        max: 10,
        note: `${withHeadings}/${count} slides have headings`,
      })
    }

    // Caption quality
    if (c.caption && typeof c.caption === 'string') {
      const maxLen = ctx.platform.limits.maxCaptionLength ?? 2000
      const len = c.caption.length
      const ratio = len / maxLen

      // Sweet spot is 30-70% of max
      const captionScore = ratio >= 0.3 && ratio <= 0.7 ? 10
        : ratio < 0.1 ? 3
        : ratio < 0.3 ? 6
        : ratio <= 0.9 ? 8
        : 5

      scores.push({
        metric: 'caption-length',
        score: captionScore,
        max: 10,
        note: `${len}/${maxLen} chars (${Math.round(ratio * 100)}%)`,
      })

      // Caption should not start with the hook text (should be complementary)
      if (c.hookText && typeof c.hookText === 'string') {
        const captionStart = c.caption.slice(0, 50).toLowerCase()
        const hookStart = c.hookText.slice(0, 30).toLowerCase()
        const isDuplicate = captionStart.includes(hookStart)
        scores.push({
          metric: 'caption-originality',
          score: isDuplicate ? 3 : 10,
          max: 10,
          note: isDuplicate ? 'Caption repeats hook text' : 'Caption complements slides',
        })
      }
    }

    // Hashtag quality
    if (Array.isArray(c.hashtags)) {
      const maxTags = ctx.platform.limits.maxHashtags ?? 10
      const count = c.hashtags.length
      const hasDupes = new Set(c.hashtags).size !== count

      scores.push({
        metric: 'hashtag-count',
        score: count > 0 && count <= maxTags ? 10 : count === 0 ? 3 : 5,
        max: 10,
        note: `${count}/${maxTags}${hasDupes ? ' (has duplicates)' : ''}`,
      })
    }

    // Brand taboo check
    if (ctx.brand.taboo?.length) {
      const allText = [
        c.hookText,
        c.caption,
        ...(Array.isArray(c.slides) ? (c.slides as Array<Record<string, unknown>>).map(s => `${s.heading ?? ''} ${s.body ?? ''}`) : []),
      ].filter(Boolean).join(' ').toLowerCase()

      const violations = ctx.brand.taboo.filter(w => allText.includes(w.toLowerCase()))
      scores.push({
        metric: 'brand-taboo',
        score: violations.length === 0 ? 10 : Math.max(0, 10 - violations.length * 3),
        max: 10,
        note: violations.length ? `Violations: ${violations.join(', ')}` : 'Clean',
      })
    }

    // Brand formatting checks
    if (ctx.brand.formatting?.emojis === false) {
      const allText = JSON.stringify(c)
      // Simple emoji detection
      const hasEmoji = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u.test(allText)
      scores.push({
        metric: 'no-emoji',
        score: hasEmoji ? 2 : 10,
        max: 10,
        note: hasEmoji ? 'Contains emoji (brand says no)' : 'No emoji',
      })
    }

    return scores
  },
}
