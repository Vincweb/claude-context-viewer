import fs from 'fs'
import type { MeasuredWindow, WindowDrop, WindowPoint, WindowSummary } from '../shared/types'

/**
 * The context window as the API measured it.
 *
 * Every reply is written to the transcript with its `usage`: the tokens that request was sent,
 * counted by the API itself. Fresh input, what was written to the cache and what was read back
 * from it add up to the whole window at that moment — the system prompt, the tools and the
 * conversation so far. It is the one figure here that is measured rather than weighed.
 *
 * Three things in a transcript would skew it and are left out. A reply is recorded once per block
 * it holds (thinking, text, each tool call), all carrying the same usage: one request, counted
 * once. A sub-agent's requests fill a window of its own. And a request that consulted an advisor
 * reports the sum of its iterations, where only the last one is what the window held.
 */

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const count = (value: unknown) => (typeof value === 'number' && value > 0 ? value : 0)

const text = (value: unknown) => (typeof value === 'string' ? value : null)

/** The usage that describes the window: the last iteration that was a request of the session's. */
const windowUsage = (usage: Record<string, unknown>) => {
  const iterations = Array.isArray(usage.iterations) ? usage.iterations.filter(isRecord) : []
  return iterations.filter((one) => one.type === 'message').at(-1) ?? usage
}

type Point = WindowPoint & { output: number; cached: number; model: string | null }

/** One request of the session's as its reply recorded it, or null for a record that is not one. */
const requestOf = (record: Record<string, unknown>) => {
  if (record.type !== 'assistant' || record.isSidechain === true) return null
  const message = isRecord(record.message) ? record.message : null
  const usage = message && isRecord(message.usage) ? message.usage : null
  if (!message || !usage) return null

  const sent = windowUsage(usage)
  const cached = count(sent.cache_read_input_tokens)
  const tokens = count(sent.input_tokens) + count(sent.cache_creation_input_tokens) + cached
  // A reply the client wrote itself — an interruption, an error — was never sent anywhere.
  if (tokens === 0) return null
  return {
    id: text(message.id) ?? text(record.requestId) ?? text(record.uuid),
    at: text(record.timestamp),
    tokens,
    cached,
    output: count(usage.output_tokens),
    model: text(message.model),
  }
}

/**
 * Reads usage out of records as they go by. Fed every record of a transcript in order, or only
 * those that matter to it: the replies and the compaction boundaries.
 */
export class WindowReader {
  private points: Point[] = []
  private byMessage = new Map<string, Point>()
  private drops: WindowDrop[] = []
  /** A boundary still waiting for the request that follows it. */
  private open: WindowDrop | null = null
  private models: string[] = []

  feed(record: Record<string, unknown>) {
    if (record.type === 'system' && record.subtype === 'compact_boundary') return this.drop(record)
    const request = requestOf(record)
    if (!request) return
    const { id, ...measured } = request
    const seen = id ? this.byMessage.get(id) : undefined
    if (seen) {
      // The same request again, one block later: only its reply has grown.
      seen.output = Math.max(seen.output, measured.output)
      return
    }

    const point: Point = { n: this.points.length + 1, ...measured }
    this.points.push(point)
    if (id) this.byMessage.set(id, point)
    if (point.model && !this.models.includes(point.model)) this.models.push(point.model)
    if (this.open) {
      this.open.after = point.tokens
      this.open.n = point.n
      this.open = null
    }
  }

  /** A compaction: the window before it is the last request's, the one after is still to come. */
  private drop(record: Record<string, unknown>) {
    const metadata = isRecord(record.compactMetadata) ? record.compactMetadata : {}
    this.open = {
      at: text(record.timestamp),
      trigger: text(metadata.trigger),
      before: this.points.at(-1)?.tokens ?? null,
      after: null,
      n: null,
    }
    this.drops.push(this.open)
  }

  summary(): WindowSummary | null {
    const first = this.points[0]
    const last = this.points.at(-1)
    if (!first || !last) return null
    return {
      requests: this.points.length,
      now: last.tokens,
      peak: this.points.reduce((peak, point) => Math.max(peak, point.tokens), 0),
      start: first.tokens,
      compactions: this.drops.length,
      model: last.model,
    }
  }

  window(): MeasuredWindow | null {
    const summary = this.summary()
    const last = this.points.at(-1)
    if (!summary || !last) return null
    return {
      ...summary,
      cached: last.cached,
      output: this.points.reduce((sum, point) => sum + point.output, 0),
      models: this.models,
      points: thin(this.points, new Set(this.drops.map((drop) => drop.n))),
      drops: this.drops,
    }
  }
}

/** Enough points to draw every pixel of a wide chart, and few enough to send without a thought. */
const MAX_POINTS = 600

/**
 * A long session, thinned to what a curve can show: the highest point of each stretch, and the
 * first request after every compaction, which is the low point a stretch's highest would hide.
 */
const thin = (points: Point[], keep: Set<number | null>): WindowPoint[] => {
  const plain = ({ n, at, tokens }: Point) => ({ n, at, tokens })
  if (points.length <= MAX_POINTS) return points.map(plain)
  const size = Math.ceil(points.length / MAX_POINTS)
  const kept: Point[] = []
  for (let start = 0; start < points.length; start += size) {
    const stretch = points.slice(start, start + size)
    const highest = stretch.reduce((best, point) => (point.tokens > best.tokens ? point : best))
    kept.push(...stretch.filter((point) => point === highest || keep.has(point.n)))
  }
  // The last request is where the session stands now, whatever its stretch peaked at.
  const last = points.at(-1)
  if (last && kept.at(-1) !== last) kept.push(last)
  return kept.map(plain)
}

/** What a line must contain to matter here. Looked for in the raw bytes, before any parsing. */
const MARKS = ['"usage":', '"compact_boundary"'].map((mark) => Buffer.from(mark))

const NEWLINE = 0x0a

/**
 * Feeds `reader` the lines of `buffer` that can matter to it, and returns how many bytes of it
 * were whole lines. Most of a transcript is tool output and attachments: finding the few lines
 * that carry usage in the bytes, and parsing only those, reads a 40 MB session in a blink.
 */
const feedLines = (reader: WindowReader, buffer: Buffer) => {
  const end = buffer.lastIndexOf(NEWLINE) + 1
  // Where each mark comes next. Looked up again only once the reading has passed it: a mark that
  // is rare would otherwise be searched for to the end of the buffer after every line read.
  const next = MARKS.map((mark) => buffer.indexOf(mark))
  let from = 0
  while (from < end) {
    let hit = -1
    for (const [index, mark] of MARKS.entries()) {
      let at = next[index] ?? -1
      if (at !== -1 && at < from) next[index] = at = buffer.indexOf(mark, from)
      if (at !== -1 && (hit === -1 || at < hit)) hit = at
    }
    if (hit === -1 || hit >= end) break
    const start = buffer.lastIndexOf(NEWLINE, hit) + 1
    const stop = buffer.indexOf(NEWLINE, hit)
    try {
      const record: unknown = JSON.parse(buffer.toString('utf8', start, stop))
      if (isRecord(record)) reader.feed(record)
    } catch {
      // A line this version cannot parse is skipped, as everywhere else a transcript is read.
    }
    from = stop + 1
  }
  return end
}

type Cached = { reader: WindowReader; offset: number; size: number; mtimeMs: number }

/**
 * One reader per transcript, kept between requests. A transcript only ever grows, so a session in
 * progress costs the bytes written since the last look rather than the whole file each time.
 */
const cache = new Map<string, Cached>()

const CHUNK = 8 * 1024 * 1024

/**
 * Reads `file` from `offset` to its end into `reader`, and returns where the whole lines stop: an
 * unfinished last line, still being written, is left for the next look.
 */
const readFrom = (reader: WindowReader, file: string, offset: number, size: number) => {
  const handle = fs.openSync(file, 'r')
  try {
    let position = offset
    // Inside a line longer than a chunk: an image a tool returned, never a reply. Stepped over.
    let skipping = false
    while (position < size) {
      const buffer = Buffer.alloc(Math.min(CHUNK, size - position))
      const read = fs.readSync(handle, buffer, 0, buffer.length, position)
      if (read === 0) break
      const chunk = buffer.subarray(0, read)
      const resume = skipping ? chunk.indexOf(NEWLINE) + 1 : 0
      if (skipping && resume === 0) {
        position += read
        continue
      }
      skipping = false
      const whole = feedLines(reader, chunk.subarray(resume))
      if (whole > 0) {
        position += resume + whole
        continue
      }
      if (position + read >= size) return position + resume
      position += read
      skipping = true
    }
    return position
  } finally {
    fs.closeSync(handle)
  }
}

/** The reader for `file`, brought up to date with what the file holds now. */
const readerFor = (file: string) => {
  let stat: fs.Stats
  try {
    stat = fs.statSync(file)
  } catch {
    cache.delete(file)
    return null
  }
  const known = cache.get(file)
  if (known && known.size === stat.size && known.mtimeMs === stat.mtimeMs) return known.reader
  // Smaller than last time means rewritten, not appended to: start over.
  const resume = known && stat.size >= known.size ? known : null
  const reader = resume?.reader ?? new WindowReader()
  try {
    const offset = readFrom(reader, file, resume?.offset ?? 0, stat.size)
    cache.set(file, { reader, offset, size: stat.size, mtimeMs: stat.mtimeMs })
  } catch {
    cache.delete(file)
    return null
  }
  return reader
}

/** A transcript's measured window in a few figures, without parsing the transcript. */
export const readWindowSummary = (file: string) => readerFor(file)?.summary() ?? null

/** How far into a transcript the first reply is looked for: past any first prompt, images apart. */
const HEAD = 4 * 1024 * 1024

/**
 * What each transcript held at its first request, and how long the file was when that was looked
 * for. The first request is written once and never again, so an answer is kept for good; a
 * transcript nobody has answered yet is looked at again only once it has grown.
 */
const starts = new Map<string, { size: number; start: number | null }>()

/**
 * The window at a session's first request: the whole starting stack and the first prompt, before
 * any reply. Read from the head of the transcript alone, so it can be asked of every project.
 */
export const readWindowStart = (file: string) => {
  const known = starts.get(file)
  if (known && known.start !== null) return known.start
  let handle: number
  try {
    handle = fs.openSync(file, 'r')
  } catch {
    return null
  }
  try {
    const { size } = fs.fstatSync(handle)
    if (known?.size === size) return null
    const buffer = Buffer.alloc(Math.min(HEAD, size))
    const read = fs.readSync(handle, buffer, 0, buffer.length, 0)
    const reader = new WindowReader()
    feedLines(reader, buffer.subarray(0, read))
    const start = reader.summary()?.start ?? null
    starts.set(file, { size, start })
    return start
  } catch {
    return null
  } finally {
    fs.closeSync(handle)
  }
}
