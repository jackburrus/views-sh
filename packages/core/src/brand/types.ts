export type BrandPack = {
  /** Brand voice description */
  voice: string
  /** Tone modifiers */
  tone: string
  /** Words/phrases to never use */
  taboo?: string[]
  /** Formatting conventions */
  formatting?: {
    emojis: boolean
    maxSentenceLength?: number
    bulletStyle?: 'none' | 'dash' | 'dot'
  }
  /** CTA preferences */
  cta?: {
    style: 'soft' | 'direct' | 'question'
    defaultAction?: string
  }
  /** Claims policy */
  claims?: {
    requireSources: boolean
    bannedClaims?: string[]
  }
  /** Visual identity */
  visual: {
    colors: string[]
    fonts: string[]
    logoPath?: string
  }
  /** Canonical product names / spellings */
  terminology?: Record<string, string>
}
