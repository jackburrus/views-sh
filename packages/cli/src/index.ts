#!/usr/bin/env bun
import { defineCommand, runMain } from 'citty'
import { initCommand } from './commands/init.ts'
import { doctorCommand } from './commands/doctor.ts'
import { runCommand } from './commands/run.ts'
import { inspectCommand } from './commands/inspect.ts'
import { lintCommand } from './commands/lint.ts'
import { cacheCommand } from './commands/cache.ts'
import { slideshowCommand } from './commands/slideshow.ts'
import { captionCommand } from './commands/caption.ts'
import { scoreCommand } from './commands/score.ts'
import { explainCommand } from './commands/explain.ts'
import { renderCommand } from './commands/render.ts'
import { resumeCommand } from './commands/resume.ts'
import { packCommand } from './commands/pack.ts'
import { serveCommand } from './commands/serve.ts'
import { createCommand } from './commands/create.ts'
import { analyzeCommand } from './commands/analyze.ts'

const main = defineCommand({
  meta: {
    name: 'views',
    version: '0.0.1',
    description: 'A content build system with composable SDK ergonomics',
  },
  subCommands: {
    init: initCommand,
    doctor: doctorCommand,
    run: runCommand,
    resume: resumeCommand,
    inspect: inspectCommand,
    explain: explainCommand,
    lint: lintCommand,
    score: scoreCommand,
    cache: cacheCommand,
    create: createCommand,
    analyze: analyzeCommand,
    slideshow: slideshowCommand,
    caption: captionCommand,
    render: renderCommand,
    pack: packCommand,
    serve: serveCommand,
  },
})

runMain(main)
