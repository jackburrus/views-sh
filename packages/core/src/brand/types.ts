export type ColorRoles = {
  primary: string
  secondary?: string
  accent?: string
  background: string
  text: string
  textSecondary?: string
}

export type FontRoles = {
  heading: string
  body: string
  caption?: string
}

export type LogoConfig = {
  path: string
  width?: number
  height?: number
}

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
  /** Visual identity — semantic color and font roles */
  visual: {
    colors: ColorRoles
    fonts: FontRoles
    logo?: LogoConfig
  }
  /** Canonical product names / spellings */
  terminology?: Record<string, string>
}
