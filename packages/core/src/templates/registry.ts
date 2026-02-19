import type { Template } from './types.ts'

const templates = new Map<string, Template>()

/** Register a template in the global registry */
export function registerTemplate(template: Template): void {
  templates.set(template.id, template)
}

/** Resolve a template by ID */
export function resolveTemplate(id: string): Template | undefined {
  return templates.get(id)
}

/** List all registered template IDs */
export function listTemplates(): string[] {
  return Array.from(templates.keys())
}

/** Get all registered templates */
export function getTemplates(): Map<string, Template> {
  return templates
}

/** Register multiple templates at once */
export function registerTemplates(tpls: Template[]): void {
  for (const t of tpls) {
    templates.set(t.id, t)
  }
}
