import { defineCommand } from 'citty'
import * as p from '@clack/prompts'
import { mkdir } from 'node:fs/promises'

const DEFAULT_CONFIG = `import { defineViews, pipeline } from 'views'
import { tiktok } from 'views/platforms'
import { anthropic } from 'views/providers'

export default defineViews({
  platform: tiktok(),
  provider: anthropic(),
  brand: './brand.views.ts',
  pipelines: {},
})
`

const DEFAULT_BRAND = `import { defineBrand } from 'views'

export default defineBrand({
  voice: 'Casual, direct, helpful. Like explaining to a friend over coffee.',
  tone: 'confident but not arrogant',
  taboo: [],
  formatting: {
    emojis: false,
    maxSentenceLength: 20,
    bulletStyle: 'none',
  },
  cta: {
    style: 'question',
    defaultAction: 'Follow for more',
  },
  claims: {
    requireSources: false,
    bannedClaims: [],
  },
  visual: {
    colors: {
      primary: '#1a1a2e',
      secondary: '#16213e',
      accent: '#e94560',
      background: '#0f3460',
      text: '#ffffff',
    },
    fonts: {
      heading: 'Inter',
      body: 'JetBrains Mono',
    },
  },
})
`

export const initCommand = defineCommand({
  meta: {
    name: 'init',
    description: 'Initialize a new Views project',
  },
  async run() {
    p.intro('views init')

    const configFile = Bun.file('views.config.ts')
    const brandFile = Bun.file('brand.views.ts')

    const configExists = await configFile.exists()
    const brandExists = await brandFile.exists()

    if (configExists || brandExists) {
      const overwrite = await p.confirm({
        message: 'Config files already exist. Overwrite?',
        initialValue: false,
      })
      if (p.isCancel(overwrite) || !overwrite) {
        p.cancel('Init cancelled.')
        return
      }
    }

    const s = p.spinner()

    s.start('Creating project structure')

    // Create .views directory
    await mkdir('.views/runs', { recursive: true })
    await mkdir('.views/cache', { recursive: true })

    // Write config file
    await Bun.write('views.config.ts', DEFAULT_CONFIG)

    // Write brand file
    await Bun.write('brand.views.ts', DEFAULT_BRAND)

    // Ensure .views is in .gitignore
    const gitignorePath = '.gitignore'
    const gitignoreFile = Bun.file(gitignorePath)
    if (await gitignoreFile.exists()) {
      const content = await gitignoreFile.text()
      if (!content.includes('.views/')) {
        await Bun.write(gitignorePath, content.trimEnd() + '\n\n# views local state\n.views/\n')
      }
    } else {
      await Bun.write(gitignorePath, '# views local state\n.views/\n')
    }

    s.stop('Project structure created')

    p.note(
      [
        'views.config.ts  — pipeline configuration',
        'brand.views.ts   — brand voice & visual identity',
        '.views/          — local runs & cache (gitignored)',
      ].join('\n'),
      'Created files',
    )

    p.outro('Run `views doctor` to check your environment.')
  },
})
