/**
 * Example 06: Template Registry & Discovery
 *
 * Shows how to list, find, and filter templates from the registry.
 */
import {
  listTemplates,
  findTemplates,
  resolveTemplate,
  registerTemplate,
} from '../packages/core/src/index.ts'
import type { Template } from '../packages/core/src/index.ts'

console.log('=== Template Registry ===\n')

// List all registered templates
const all = listTemplates()
console.log(`All templates (${all.length}):`)
for (const id of all) {
  const t = resolveTemplate(id)!
  console.log(`  ${id.padEnd(25)} ${t.platform.padEnd(12)} ${t.dimensions.width}x${t.dimensions.height}  "${t.description ?? ''}"`)
}

// Find by platform
console.log('\n--- TikTok templates ---')
for (const t of findTemplates({ platform: 'tiktok' })) {
  console.log(`  ${t.id} — ${t.name}`)
}

console.log('\n--- Instagram templates ---')
for (const t of findTemplates({ platform: 'instagram' })) {
  console.log(`  ${t.id} — ${t.name}`)
}

// Find by tags
console.log('\n--- Templates tagged "carousel" ---')
for (const t of findTemplates({ tags: ['carousel'] })) {
  console.log(`  ${t.id} (${t.platform}) — ${t.name}`)
}

// Register a custom template and find it
const customTemplate: Template = {
  id: 'custom-minimal',
  name: 'Minimal Dark',
  platform: 'tiktok',
  description: 'Ultra-minimal dark layout',
  tags: ['minimal', 'dark', 'custom'],
  dimensions: { width: 1080, height: 1920 },
  slots: [
    { name: 'text', accepts: ['text'], required: true },
  ],
  baseFrame({ slotValues }) {
    return {
      background: { color: '#000000' },
      elements: [{
        type: 'text',
        content: slotValues.text ?? '',
        style: { size: 48, color: '#ffffff', align: 'center' },
        layout: { x: 80, y: 900, width: 920 },
      }],
    }
  },
}

registerTemplate(customTemplate)
console.log(`\nRegistered custom template: ${customTemplate.id}`)

console.log('\n--- Templates tagged "custom" ---')
for (const t of findTemplates({ tags: ['custom'] })) {
  console.log(`  ${t.id} (${t.platform}) — ${t.name}`)
}
