import type { ValidationIssue } from '../platforms/types.ts'

export type LintResult = {
  errors: ValidationIssue[]
  warnings: ValidationIssue[]
  passed: string[]
}
