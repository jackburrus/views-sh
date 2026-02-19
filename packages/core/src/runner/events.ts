export type RunEvent = {
  type: string
  timestamp: string
  [key: string]: unknown
}

export class EventEmitter {
  private path: string

  constructor(eventsPath: string) {
    this.path = eventsPath
  }

  async emit(event: Omit<RunEvent, 'timestamp'>): Promise<void> {
    const line = JSON.stringify({
      ...event,
      timestamp: new Date().toISOString(),
    }) + '\n'
    const file = Bun.file(this.path)
    const existing = await file.exists() ? await file.text() : ''
    await Bun.write(this.path, existing + line)
  }

  async read(): Promise<RunEvent[]> {
    const file = Bun.file(this.path)
    if (!await file.exists()) return []
    const text = await file.text()
    return text
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line))
  }
}
