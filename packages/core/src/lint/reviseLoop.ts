import type { Platform, PlatformContent } from '../platforms/types.ts'
import type { Provider } from '../providers/types.ts'
import type { BrandPack } from '../brand/types.ts'
import { lint, normalize } from './linter.ts'
import type { LintResult } from './types.ts'

const MAX_REVISE_ATTEMPTS = 2

export type ReviseLoopResult<T> = {
  data: T
  lintResult: LintResult
  revised: boolean
  revisionCount: number
  changes: string[]
}

/**
 * Generate → Lint → Revise loop.
 *
 * 1. Generate content using the provided function
 * 2. Normalize with platform hooks
 * 3. Lint the result
 * 4. If lint errors exist, ask the provider to fix them
 * 5. Repeat up to MAX_REVISE_ATTEMPTS times
 */
export async function reviseLoop<T extends PlatformContent>(
  generate: () => Promise<T>,
  opts: {
    platform: Platform
    provider: Provider
    brand: BrandPack
    /** Called to revise content after lint errors. If not provided, uses normalize only. */
    revise?: (content: T, errors: string[]) => Promise<T>
  },
): Promise<ReviseLoopResult<T>> {
  let data = await generate()
  const allChanges: string[] = []
  let revisionCount = 0

  for (let attempt = 0; attempt <= MAX_REVISE_ATTEMPTS; attempt++) {
    // Normalize first
    const { content: normalized, changes } = normalize(data as PlatformContent, opts.platform)
    allChanges.push(...changes)
    data = { ...data, ...normalized } as T

    // Lint
    const lintResult = lint(data as PlatformContent, opts.platform, opts.brand)

    // If clean or only warnings, we're done
    if (lintResult.errors.length === 0) {
      return {
        data,
        lintResult,
        revised: revisionCount > 0,
        revisionCount,
        changes: allChanges,
      }
    }

    // If we've exhausted retries, return with errors
    if (attempt === MAX_REVISE_ATTEMPTS) {
      return {
        data,
        lintResult,
        revised: revisionCount > 0,
        revisionCount,
        changes: allChanges,
      }
    }

    // Try to revise
    if (opts.revise) {
      const errorMessages = lintResult.errors.map(e => `${e.field}: ${e.message}`)
      data = await opts.revise(data, errorMessages)
      revisionCount++
      allChanges.push(`Revision ${revisionCount}: fixed ${errorMessages.length} error(s)`)
    } else {
      // No revise function — normalize is all we can do
      break
    }
  }

  const finalLint = lint(data as PlatformContent, opts.platform, opts.brand)
  return {
    data,
    lintResult: finalLint,
    revised: revisionCount > 0,
    revisionCount,
    changes: allChanges,
  }
}
