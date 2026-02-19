import { z } from 'zod'
import { defineStep } from './defineStep.ts'
import { hash } from '../utils/hash.ts'

const exportInputSchema = z.object({
  topic: z.string().optional(),
  outputDir: z.string().optional(),
})

export type ExportBundleOptions = {
  outputDir?: string
}

export const exportBundle = (opts?: ExportBundleOptions) =>
  defineStep({
    id: 'export',
    version: '1',
    inputSchema: exportInputSchema,
    outputSchema: z.any(),

    cacheKey: (inputs, _config) =>
      hash({ step: 'export', inputs }),

    async run(ctx, inputs) {
      const { mkdir, copyFile } = await import('node:fs/promises')
      const { basename } = await import('node:path')

      const outputDir = opts?.outputDir ?? (inputs as any).outputDir ?? `./output/${ctx.runId}`
      await mkdir(outputDir, { recursive: true })

      ctx.log.info(`Exporting bundle to ${outputDir}`)

      const exportedFiles: string[] = []

      // Copy rendered files
      try {
        const renderArtifact = ctx.getArtifact<{
          files: string[]
          hookText?: string
          template: string
        }>('render')

        for (const srcPath of renderArtifact.data.files) {
          const destPath = `${outputDir}/${basename(srcPath)}`
          await copyFile(srcPath, destPath)
          exportedFiles.push(destPath)
        }
      } catch {
        ctx.log.warn('No render artifact found — exporting metadata only')
      }

      // Write caption file
      try {
        const captionArtifact = ctx.getArtifact<{
          caption: string
          hashtags: string[]
        }>('caption')

        const captionContent = [
          captionArtifact.data.caption,
          '',
          captionArtifact.data.hashtags.map(t => `#${t}`).join(' '),
        ].join('\n')

        await Bun.write(`${outputDir}/caption.txt`, captionContent)
        exportedFiles.push(`${outputDir}/caption.txt`)
      } catch {
        ctx.log.warn('No caption artifact found')
      }

      // Write metadata
      const metadata = {
        runId: ctx.runId,
        platform: ctx.platform.id,
        exportedAt: new Date().toISOString(),
        files: exportedFiles.map(f => basename(f)),
      }
      await Bun.write(`${outputDir}/metadata.json`, JSON.stringify(metadata, null, 2))
      exportedFiles.push(`${outputDir}/metadata.json`)

      ctx.log.info(`Exported ${exportedFiles.length} files to ${outputDir}`)

      return ctx.writeArtifact('views.export.v1', {
        outputDir,
        files: exportedFiles,
        metadata,
      })
    },
  })
