import Anthropic from '@anthropic-ai/sdk'
import type { Provider, CompletionParams, CompletionResult } from './types.ts'
import { structuredComplete } from './structured.ts'
import type { z } from 'zod'

export type AnthropicProviderOptions = {
  model?: string
  apiKey?: string
  maxTokens?: number
  temperature?: number
}

export const anthropic = (opts?: AnthropicProviderOptions): Provider => {
  const defaultModel = opts?.model ?? 'claude-sonnet-4-20250514'
  const defaultMaxTokens = opts?.maxTokens ?? 4096
  const defaultTemperature = opts?.temperature ?? 0.7

  const client = new Anthropic({
    apiKey: opts?.apiKey ?? process.env.ANTHROPIC_API_KEY,
  })

  async function complete(params: CompletionParams): Promise<CompletionResult> {
    const model = params.model ?? defaultModel
    const messages = params.messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: typeof m.content === 'string' ? m.content : m.content.map((b) => {
          if (b.type === 'text') return { type: 'text' as const, text: b.text }
          return { type: 'text' as const, text: `[image: ${b.source}]` }
        }),
      }))

    const systemMsg = params.system
      ?? params.messages.find((m) => m.role === 'system')?.content
    const system = typeof systemMsg === 'string' ? systemMsg : undefined

    const response = await client.messages.create({
      model,
      max_tokens: params.maxTokens ?? defaultMaxTokens,
      temperature: params.temperature ?? defaultTemperature,
      system,
      messages,
    })

    const text = response.content
      .filter((block): block is Anthropic.TextBlock => block.type === 'text')
      .map((block) => block.text)
      .join('')

    return {
      text,
      usage: {
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
      },
      requestId: response.id,
    }
  }

  const provider: Provider = {
    id: `anthropic:${defaultModel}`,
    complete,
    async structured<T>(params: CompletionParams & { schema: z.ZodSchema<T> }): Promise<{ data: T } & CompletionResult> {
      return structuredComplete(provider, params.schema, params)
    },
  }

  return provider
}
