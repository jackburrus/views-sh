import type { Message } from '../providers/types.ts'

export type PromptPack<TContext = unknown> = {
  /** Unique ID */
  id: string
  /** Semver — bump this to bust cache */
  version: string
  /** Render system + user messages from context */
  render: (ctx: TContext) => {
    system: string
    messages: Message[]
  }
  /** Optional few-shot examples */
  examples?: Array<{ input: string; output: string }>
  /** Optional eval rubric (used by scoring) */
  evalRubric?: string
}
