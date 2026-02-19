import type { Provider, CompletionParams, CompletionResult } from './types.ts'
import type { z } from 'zod'

const MAX_REPAIR_ATTEMPTS = 2

export class StructuredOutputError extends Error {
  raw: string
  schemaDescription?: string

  constructor(message: string, opts: { raw: string; schema?: string }) {
    super(message)
    this.name = 'StructuredOutputError'
    this.raw = opts.raw
    this.schemaDescription = opts.schema
  }
}

export async function structuredComplete<T>(
  provider: Provider,
  schema: z.ZodSchema<T>,
  params: CompletionParams
): Promise<{ data: T; text: string; repaired: boolean } & CompletionResult> {
  const result = await provider.complete({
    ...params,
    system: `${params.system ?? ''}\n\nRespond ONLY with valid JSON. No preamble, no markdown fences.`,
  })

  // Attempt 1: Direct parse + validate
  try {
    const parsed = JSON.parse(result.text)
    const validated = schema.parse(parsed)
    return { data: validated, text: result.text, repaired: false, usage: result.usage, requestId: result.requestId }
  } catch (parseError) {
    // Attempt 2: Extract JSON substring
    const jsonMatch = result.text.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0])
        const validated = schema.parse(parsed)
        return { data: validated, text: result.text, repaired: true, usage: result.usage, requestId: result.requestId }
      } catch {
        // Fall through to repair loop
      }
    }

    // Attempt 3+: Ask the model to fix it
    for (let attempt = 0; attempt < MAX_REPAIR_ATTEMPTS; attempt++) {
      const repairResult = await provider.complete({
        ...params,
        messages: [
          ...params.messages,
          { role: 'assistant', content: result.text },
          {
            role: 'user',
            content: `Your response was not valid JSON or didn't match the schema. Error: ${parseError}. Please fix and return ONLY the corrected JSON.`,
          },
        ],
      })

      try {
        const parsed = JSON.parse(repairResult.text)
        const validated = schema.parse(parsed)
        return {
          data: validated,
          text: repairResult.text,
          repaired: true,
          usage: {
            inputTokens: result.usage.inputTokens + repairResult.usage.inputTokens,
            outputTokens: result.usage.outputTokens + repairResult.usage.outputTokens,
          },
          requestId: repairResult.requestId,
        }
      } catch {
        continue
      }
    }

    throw new StructuredOutputError(
      `Failed to get valid structured output after ${MAX_REPAIR_ATTEMPTS} repair attempts`,
      { raw: result.text }
    )
  }
}
