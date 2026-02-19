import type { Platform, ValidationIssue, PlatformContent } from '../platforms/types.ts'
import type { BrandPack } from '../brand/types.ts'
import type { LintResult } from './types.ts'

/**
 * Lint content against platform constraints and brand rules.
 * Returns structured results with errors, warnings, and passed checks.
 */
export function lint(
  content: PlatformContent,
  platform: Platform,
  brand?: BrandPack,
): LintResult {
  const errors: ValidationIssue[] = []
  const warnings: ValidationIssue[] = []
  const passed: string[] = []

  // Platform validation hooks
  if (platform.validate) {
    const issues = platform.validate(content)
    for (const issue of issues) {
      if (issue.level === 'error') errors.push(issue)
      else warnings.push(issue)
    }
  }

  // Built-in structural checks
  if (content.caption !== undefined) {
    const maxLen = platform.limits.maxCaptionLength
    if (maxLen) {
      if (content.caption.length <= maxLen) {
        passed.push(`caption-length: ${content.caption.length}/${maxLen} chars`)
      }
      // Platform validate already catches the error case
    }
  }

  if (content.hashtags !== undefined) {
    const maxTags = platform.limits.maxHashtags
    if (maxTags) {
      if (content.hashtags.length <= maxTags) {
        passed.push(`hashtag-count: ${content.hashtags.length}/${maxTags}`)
      }
    }

    // Check for duplicates
    const unique = new Set(content.hashtags)
    if (unique.size !== content.hashtags.length) {
      warnings.push({
        level: 'warning',
        message: `Duplicate hashtags found`,
        field: 'hashtags',
      })
    }
  }

  if (content.slides !== undefined) {
    const maxSlides = platform.limits.maxSlides
    if (maxSlides) {
      if (content.slides.length <= maxSlides) {
        passed.push(`slide-count: ${content.slides.length}/${maxSlides}`)
      }
    }

    // Check for empty slides
    for (let i = 0; i < content.slides.length; i++) {
      const slide = content.slides[i] as Record<string, unknown>
      if (!slide.body && !slide.heading) {
        warnings.push({
          level: 'warning',
          message: `Slide ${i + 1} has no content`,
          field: `slides[${i}]`,
        })
      }
    }
  }

  if (content.duration !== undefined && platform.limits.maxDuration) {
    if (content.duration <= platform.limits.maxDuration) {
      passed.push(`duration: ${content.duration}/${platform.limits.maxDuration}s`)
    }
  }

  // Brand checks
  if (brand) {
    const allText = [
      content.caption,
      content.hookText,
      ...(content.slides ?? []).map(s => {
        const slide = s as Record<string, unknown>
        return `${slide.heading ?? ''} ${slide.body ?? ''}`
      }),
    ].filter(Boolean).join(' ')

    // Taboo word check
    if (brand.taboo?.length) {
      const violations = brand.taboo.filter(w => allText.toLowerCase().includes(w.toLowerCase()))
      if (violations.length > 0) {
        errors.push({
          level: 'error',
          message: `Brand taboo words used: ${violations.join(', ')}`,
          field: 'brand-taboo',
        })
      } else {
        passed.push('brand-taboo: clean')
      }
    }

    // Emoji check
    if (brand.formatting?.emojis === false) {
      const hasEmoji = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u.test(allText)
      if (hasEmoji) {
        warnings.push({
          level: 'warning',
          message: 'Content contains emoji but brand forbids them',
          field: 'brand-emoji',
        })
      } else {
        passed.push('brand-emoji: clean')
      }
    }
  }

  return { errors, warnings, passed }
}

/**
 * Normalize content using platform hooks.
 * Returns the normalized content and a list of changes made.
 */
export function normalize(
  content: PlatformContent,
  platform: Platform,
): { content: PlatformContent; changes: string[] } {
  const changes: string[] = []
  const result = { ...content }

  if (platform.normalize) {
    if (result.caption && platform.normalize.caption) {
      const before = result.caption
      result.caption = platform.normalize.caption(result.caption)
      if (before !== result.caption) {
        changes.push(`Caption truncated: ${before.length} → ${result.caption.length} chars`)
      }
    }

    if (result.hashtags && platform.normalize.hashtags) {
      const before = result.hashtags.length
      result.hashtags = platform.normalize.hashtags(result.hashtags)
      if (before !== result.hashtags.length) {
        changes.push(`Hashtags reduced: ${before} → ${result.hashtags.length}`)
      }
    }

    if (result.slides && platform.normalize.slideCount) {
      const before = result.slides.length
      const maxSlides = platform.normalize.slideCount(before)
      if (before > maxSlides) {
        result.slides = result.slides.slice(0, maxSlides)
        changes.push(`Slides truncated: ${before} → ${maxSlides}`)
      }
    }
  }

  return { content: result, changes }
}

/**
 * Lint → Normalize → Re-lint.
 * Returns the final lint result and the (possibly normalized) content.
 */
export function lintAndNormalize(
  content: PlatformContent,
  platform: Platform,
  brand?: BrandPack,
): { result: LintResult; content: PlatformContent; changes: string[] } {
  // First lint
  const firstLint = lint(content, platform, brand)

  // If there are errors that normalization can fix, normalize and re-lint
  if (firstLint.errors.length > 0) {
    const { content: normalized, changes } = normalize(content, platform)
    const secondLint = lint(normalized, platform, brand)
    return { result: secondLint, content: normalized, changes }
  }

  return { result: firstLint, content, changes: [] }
}
