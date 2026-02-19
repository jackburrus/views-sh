import type { Step } from './types.ts'

export function defineStep<TInput = unknown, TOutput = unknown>(
  step: Step<TInput, TOutput>
): Step<TInput, TOutput> {
  return step
}
