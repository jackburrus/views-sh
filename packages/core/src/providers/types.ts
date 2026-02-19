import type { z } from 'zod'

export type Message = {
  role: 'system' | 'user' | 'assistant'
  content: string | ContentBlock[]
}

export type ContentBlock =
  | { type: 'text'; text: string }
  | { type: 'image'; source: string }

export type CompletionParams = {
  messages: Message[]
  model?: string
  maxTokens?: number
  temperature?: number
  system?: string
}

export type CompletionResult = {
  text: string
  usage: { inputTokens: number; outputTokens: number }
  costEstimate?: number
  requestId?: string
}

export type Provider = {
  id: string

  complete(params: CompletionParams): Promise<CompletionResult>

  structured<T>(params: CompletionParams & {
    schema: z.ZodSchema<T>
  }): Promise<{ data: T } & CompletionResult>

  generateImage?(params: {
    prompt: string
    width: number
    height: number
  }): Promise<Buffer>
}
