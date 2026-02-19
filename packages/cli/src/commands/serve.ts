import { defineCommand } from 'citty'
import * as p from '@clack/prompts'

export const serveCommand = defineCommand({
  meta: {
    name: 'serve',
    description: 'Start a web UI for browsing runs and artifacts',
  },
  args: {
    port: {
      type: 'string',
      description: 'Port to listen on',
      default: '4040',
    },
  },
  async run({ args }) {
    const port = parseInt(args.port, 10)

    p.intro(`views serve — http://localhost:${port}`)

    const { listArtifacts } = await import('views')

    // List available runs
    async function listRuns(): Promise<Array<{ runId: string; run: any }>> {
      const glob = new Bun.Glob('.views/runs/*/run.json')
      const runs: Array<{ runId: string; run: any }> = []
      try {
        for await (const path of glob.scan('.')) {
          const content = await Bun.file(path).text()
          const run = JSON.parse(content)
          runs.push({ runId: run.runId, run })
        }
      } catch {
        // No runs directory
      }
      runs.sort((a, b) => b.run.createdAt.localeCompare(a.run.createdAt))
      return runs
    }

    // Serve rendered files (images, audio)
    async function serveFile(path: string): Promise<Response> {
      const file = Bun.file(path)
      if (!await file.exists()) {
        return Response.json({ error: 'Not found' }, { status: 404 })
      }
      return new Response(file, {
        headers: { 'Content-Type': file.type || 'application/octet-stream' },
      })
    }

    const server = Bun.serve({
      port,
      async fetch(req) {
        const url = new URL(req.url)
        const path = url.pathname

        // CORS headers for local dev
        const corsHeaders = {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        }

        if (req.method === 'OPTIONS') {
          return new Response(null, { headers: corsHeaders })
        }

        // API routes
        if (path === '/api/runs') {
          const runs = await listRuns()
          return Response.json(runs.map(r => r.run), { headers: corsHeaders })
        }

        if (path.match(/^\/api\/runs\/[^/]+$/)) {
          const runId = path.split('/')[3]!
          const file = Bun.file(`.views/runs/${runId}/run.json`)
          if (!await file.exists()) {
            return Response.json({ error: 'Run not found' }, { status: 404, headers: corsHeaders })
          }
          const run = JSON.parse(await file.text())
          return Response.json(run, { headers: corsHeaders })
        }

        if (path.match(/^\/api\/runs\/[^/]+\/artifacts$/)) {
          const runId = path.split('/')[3]!
          const artifacts = await listArtifacts(runId)
          return Response.json(artifacts, { headers: corsHeaders })
        }

        if (path.match(/^\/api\/runs\/[^/]+\/events$/)) {
          const runId = path.split('/')[3]!
          const eventsFile = Bun.file(`.views/runs/${runId}/events.jsonl`)
          if (!await eventsFile.exists()) {
            return Response.json([], { headers: corsHeaders })
          }
          const text = await eventsFile.text()
          const events = text.trim().split('\n').filter(Boolean).map(line => JSON.parse(line))
          return Response.json(events, { headers: corsHeaders })
        }

        // Serve rendered files
        if (path.match(/^\/files\/[^/]+\/.+/)) {
          const parts = path.replace('/files/', '').split('/')
          const runId = parts[0]!
          const filePath = parts.slice(1).join('/')
          return serveFile(`.views/runs/${runId}/artifacts/${filePath}`)
        }

        // Web UI
        if (path === '/' || path === '/index.html') {
          return new Response(dashboardHTML(), {
            headers: { 'Content-Type': 'text/html', ...corsHeaders },
          })
        }

        return Response.json({ error: 'Not found' }, { status: 404, headers: corsHeaders })
      },
    })

    p.log.success(`API: http://localhost:${port}/api/runs`)
    p.log.info(`UI:  http://localhost:${port}`)
    p.log.info('Press Ctrl+C to stop')
  },
})

function dashboardHTML(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Views — Dashboard</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif; background: #0d1117; color: #e6edf3; }
    .container { max-width: 1200px; margin: 0 auto; padding: 24px; }
    h1 { font-size: 24px; margin-bottom: 24px; color: #58a6ff; }
    h2 { font-size: 18px; margin-bottom: 16px; }
    .run-card { background: #161b22; border: 1px solid #30363d; border-radius: 8px; padding: 16px; margin-bottom: 12px; cursor: pointer; transition: border-color 0.15s; }
    .run-card:hover { border-color: #58a6ff; }
    .run-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    .run-id { font-family: monospace; font-size: 14px; color: #58a6ff; }
    .run-status { font-size: 12px; padding: 2px 8px; border-radius: 12px; font-weight: 600; }
    .status-completed { background: #238636; color: #fff; }
    .status-failed { background: #da3633; color: #fff; }
    .status-running { background: #d29922; color: #000; }
    .run-meta { font-size: 13px; color: #8b949e; }
    .steps { margin-top: 12px; }
    .step { display: flex; align-items: center; gap: 8px; padding: 4px 0; font-size: 13px; }
    .step-icon { width: 16px; text-align: center; }
    .detail-panel { background: #161b22; border: 1px solid #30363d; border-radius: 8px; padding: 24px; margin-top: 16px; }
    .slides-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px; margin-top: 16px; }
    .slide-img { width: 100%; border-radius: 4px; border: 1px solid #30363d; }
    .back-btn { color: #58a6ff; cursor: pointer; font-size: 14px; margin-bottom: 16px; background: none; border: none; }
    .back-btn:hover { text-decoration: underline; }
    pre { background: #0d1117; border: 1px solid #30363d; border-radius: 4px; padding: 12px; overflow-x: auto; font-size: 13px; margin-top: 8px; }
    .empty { text-align: center; color: #8b949e; padding: 48px; }
  </style>
</head>
<body>
  <div class="container">
    <h1>Views Dashboard</h1>
    <div id="app"></div>
  </div>
  <script>
    const app = document.getElementById('app')

    async function fetchJSON(url) {
      const res = await fetch(url)
      return res.json()
    }

    function formatDate(iso) {
      return new Date(iso).toLocaleString()
    }

    async function showRuns() {
      const runs = await fetchJSON('/api/runs')
      if (runs.length === 0) {
        app.innerHTML = '<div class="empty">No runs yet. Create one with: views run &lt;pipeline&gt;</div>'
        return
      }
      app.innerHTML = '<h2>Runs</h2>' + runs.map(run => \`
        <div class="run-card" onclick="showRun('\${run.runId}')">
          <div class="run-header">
            <span class="run-id">\${run.runId}</span>
            <span class="run-status status-\${run.status}">\${run.status}</span>
          </div>
          <div class="run-meta">
            \${run.pipelineId} &middot; \${formatDate(run.createdAt)}
          </div>
          <div class="steps">
            \${run.steps.map(s => \`
              <div class="step">
                <span class="step-icon">\${s.status === 'completed' || s.status === 'cached' ? '✓' : s.status === 'failed' ? '✗' : '○'}</span>
                <span>\${s.stepId}</span>
                <span style="color:#8b949e">\${s.status}</span>
              </div>
            \`).join('')}
          </div>
        </div>
      \`).join('')
    }

    async function showRun(runId) {
      const [run, artifacts, events] = await Promise.all([
        fetchJSON('/api/runs/' + runId),
        fetchJSON('/api/runs/' + runId + '/artifacts'),
        fetchJSON('/api/runs/' + runId + '/events'),
      ])

      // Find rendered slide files
      const renderArtifact = artifacts.find(a => a.type === 'views.render.v1')
      const slideFiles = renderArtifact?.data?.files || []

      app.innerHTML = \`
        <button class="back-btn" onclick="showRuns()">← Back to runs</button>
        <div class="detail-panel">
          <div class="run-header">
            <span class="run-id">\${run.runId}</span>
            <span class="run-status status-\${run.status}">\${run.status}</span>
          </div>
          <div class="run-meta">
            Pipeline: \${run.pipelineId} &middot; Created: \${formatDate(run.createdAt)}
          </div>
          <h2 style="margin-top:16px">Steps</h2>
          <div class="steps">
            \${run.steps.map(s => \`
              <div class="step">
                <span class="step-icon">\${s.status === 'completed' || s.status === 'cached' ? '✓' : s.status === 'failed' ? '✗' : '○'}</span>
                <span>\${s.stepId}</span>
                <span style="color:#8b949e">\${s.status}\${s.artifactId ? ' → ' + s.artifactId : ''}</span>
              </div>
            \`).join('')}
          </div>

          \${slideFiles.length ? \`
            <h2 style="margin-top:24px">Rendered Slides</h2>
            <div class="slides-grid">
              \${slideFiles.map(f => {
                const filename = f.split('/').pop()
                return \`<img class="slide-img" src="/files/\${runId}/render/\${filename}" alt="\${filename}">\`
              }).join('')}
            </div>
          \` : ''}

          <h2 style="margin-top:24px">Artifacts</h2>
          \${artifacts.map(a => \`
            <pre>\${JSON.stringify(a, null, 2)}</pre>
          \`).join('')}

          <h2 style="margin-top:24px">Events (\${events.length})</h2>
          <pre>\${events.map(e => JSON.stringify(e)).join('\\n')}</pre>
        </div>
      \`
    }

    showRuns()
  </script>
</body>
</html>`
}
