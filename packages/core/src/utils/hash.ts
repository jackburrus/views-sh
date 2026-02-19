import { createHash } from 'crypto'

export function hash(value: unknown): string {
  const str = JSON.stringify(value, Object.keys(value as object).sort())
  return createHash('sha256').update(str).digest('hex').slice(0, 12)
}

export function hashString(value: string): string {
  return createHash('sha256').update(value).digest('hex').slice(0, 12)
}
