import type { WindowHolds, WindowPart } from '../shared/types'

/**
 * What a conversation has put in the window: what was typed, what Claude wrote back, the tools it
 * called and what they returned. The layers are what Claude Code injects around a conversation;
 * this is the conversation itself, which on a long session is most of the window.
 *
 * Weighed in characters, like the layers. An image a tool returned has none to count and is
 * counted as an image.
 */

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const text = (value: unknown) => (typeof value === 'string' ? value : null)

type Piece = {
  uuid: string | null
  kind: Exclude<WindowPart, 'stack' | 'summary'>
  chars: number
  images: number
  /** Thinking kept as a signature rather than as text. */
  sealed: number
  at: string | null
  /** For a tool result: the tool, and what it was asked. */
  name: string | null
  detail: string | null
}

/** The input fields that say, in a few words, what a tool was asked to do. */
const TELLING = ['file_path', 'path', 'command', 'pattern', 'url', 'query', 'skill', 'description']

const DETAIL_CHARS = 120

const detailOf = (input: unknown) => {
  if (!isRecord(input)) return null
  for (const field of TELLING) {
    const value = text(input[field])
    if (!value) continue
    const line = value.split('\n')[0]?.trim() ?? ''
    return line.length > DETAIL_CHARS ? `${line.slice(0, DETAIL_CHARS)}…` : line
  }
  return null
}

/** The text and the images in what a tool returned, which is a string or a list of parts. */
const weigh = (content: unknown) => {
  if (typeof content === 'string') return { chars: content.length, images: 0 }
  if (!Array.isArray(content)) return { chars: 0, images: 0 }
  let chars = 0
  let images = 0
  for (const part of content.filter(isRecord)) {
    if (part.type === 'image') images += 1
    else chars += text(part.text)?.length ?? 0
  }
  return { chars, images }
}

const HEAVIEST = 8

/** What one part of a record adds to the window, before it is tied to its record. */
type Found = Pick<Piece, 'kind' | 'chars'> &
  Partial<Pick<Piece, 'images' | 'sealed' | 'name' | 'detail'>>

type Calls = Map<string, { name: string; detail: string | null }>

const parts = (content: unknown) => (Array.isArray(content) ? content.filter(isRecord) : [])

/** A part of a user turn: something typed, an image pasted, or what a tool returned. */
const typed = (part: Record<string, unknown>, calls: Calls): Found => {
  if (part.type === 'image') return { kind: 'prompts', chars: 0, images: 1 }
  if (part.type !== 'tool_result') return { kind: 'prompts', chars: text(part.text)?.length ?? 0 }
  const call = calls.get(text(part.tool_use_id) ?? '')
  return {
    kind: 'results',
    ...weigh(part.content),
    name: call?.name ?? 'tool',
    detail: call?.detail ?? null,
  }
}

/** A part of what Claude sent back: text, thinking, or a call to a tool, which is remembered. */
const written = (part: Record<string, unknown>, calls: Calls): Found => {
  if (part.type === 'tool_use') {
    const name = text(part.name) ?? 'tool'
    const id = text(part.id)
    if (id) calls.set(id, { name, detail: detailOf(part.input) })
    return { kind: 'calls', chars: JSON.stringify(part.input ?? {}).length + name.length }
  }
  if (part.type === 'thinking' || part.type === 'redacted_thinking') {
    const thought = text(part.thinking) ?? ''
    return { kind: 'replies', chars: thought.length, sealed: thought === '' ? 1 : 0 }
  }
  return { kind: 'replies', chars: text(part.text)?.length ?? 0 }
}

/** Everything one record adds, part by part. */
const found = (record: Record<string, unknown>, content: unknown, calls: Calls): Found[] => {
  if (record.type === 'user')
    return typeof content === 'string'
      ? [{ kind: 'prompts', chars: content.length }]
      : parts(content).map((part) => typed(part, calls))
  if (record.type === 'assistant') return parts(content).map((part) => written(part, calls))
  return []
}

export class HoldsReader {
  private pieces: Piece[] = []
  /** Each tool call by its id, so a result can be given the name of what produced it. */
  private calls: Calls = new Map()

  feed(record: Record<string, unknown>) {
    if (record.isSidechain === true || !isRecord(record.message)) return
    // The summary a compaction leaves is weighed with the layers, where its text can be read.
    if (record.isCompactSummary === true) return
    const base = { uuid: text(record.uuid), at: text(record.timestamp), images: 0, sealed: 0 }
    for (const one of found(record, record.message.content, this.calls))
      if (one.chars > 0 || one.images || one.sealed)
        this.pieces.push({ ...base, name: null, detail: null, ...one })
  }

  /** A compaction: the conversation is gone from the window, but for the records it kept. */
  compact(kept: Set<string>) {
    this.pieces = this.pieces.filter((piece) => piece.uuid !== null && kept.has(piece.uuid))
  }

  /** The parts, with the two the layers already weighed: the stack and the compaction summary. */
  holds(stack: number, summary: number): WindowHolds {
    const kinds: Piece['kind'][] = ['prompts', 'replies', 'calls', 'results']
    const of = (kind: Piece['kind']) => this.pieces.filter((piece) => piece.kind === kind)
    const results = of('results')

    const byTool = new Map<string, { name: string; count: number; chars: number }>()
    for (const piece of results) {
      const name = piece.name ?? 'tool'
      const tool = byTool.get(name) ?? { name, count: 0, chars: 0 }
      byTool.set(name, tool)
      tool.count += 1
      tool.chars += piece.chars
    }

    return {
      parts: [
        { kind: 'stack' as const, chars: stack, count: 1 },
        { kind: 'summary' as const, chars: summary, count: summary > 0 ? 1 : 0 },
        ...kinds.map((kind) => ({
          kind,
          chars: of(kind).reduce((sum, piece) => sum + piece.chars, 0),
          count: of(kind).filter((piece) => piece.chars > 0).length,
        })),
      ].filter((part) => part.chars > 0),
      images: this.pieces.reduce((sum, piece) => sum + piece.images, 0),
      sealed: this.pieces.reduce((sum, piece) => sum + piece.sealed, 0),
      tools: [...byTool.values()]
        .filter((tool) => tool.chars > 0)
        .sort((a, b) => b.chars - a.chars)
        .slice(0, HEAVIEST),
      heaviest: [...results]
        .sort((a, b) => b.chars - a.chars)
        .slice(0, HEAVIEST)
        .filter((piece) => piece.chars > 0)
        .map(({ name, detail, chars, at }) => ({ name: name ?? 'tool', detail, chars, at })),
    }
  }
}
