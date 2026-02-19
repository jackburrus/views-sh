import type { Provider, CompletionParams, CompletionResult } from './types.ts'
import type { z } from 'zod'

export const mock = (responses?: Record<string, unknown>): Provider => ({
  id: 'mock',

  async complete(_params: CompletionParams): Promise<CompletionResult> {
    return {
      text: JSON.stringify(responses ?? {}),
      usage: { inputTokens: 0, outputTokens: 0 },
      costEstimate: 0,
      requestId: 'mock-request',
    }
  },

  async structured<T>(params: CompletionParams & { schema: z.ZodSchema<T> }): Promise<{ data: T } & CompletionResult> {
    const data = params.schema.parse(responses ?? {})
    return {
      data,
      text: JSON.stringify(data),
      usage: { inputTokens: 0, outputTokens: 0 },
      costEstimate: 0,
      requestId: 'mock-request',
    }
  },
})
