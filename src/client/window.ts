import type { Layer, LayerBlock, SessionSummary, WindowHolds, WindowPoint } from '../shared/types'

/**
 * The arithmetic behind the session page, kept free of the DOM so it can be tested: where the
 * curve goes, what a search finds in the loaded text, and how two sessions' stacks differ.
 */

/** Characters over four: the rule every weighed figure on the page follows. */
export const weigh = (chars: number) => Math.round(chars / 4)

const STEPS = [1, 2, 2.5, 5, 10]

/** A round top for an axis and the step between its gridlines, at most `ticks` of them. */
export const axisFor = (highest: number, ticks = 4) => {
  if (highest <= 0) return { top: 1, step: 1 }
  const magnitude = 10 ** Math.floor(Math.log10(highest / ticks))
  const step = (STEPS.find((one) => one * magnitude * ticks >= highest) ?? 10) * magnitude
  return { top: Math.ceil(highest / step) * step, step }
}

export type Frame = { width: number; height: number; left: number; right: number; top: number }

/**
 * The curve inside its frame. Requests are spread evenly from left to right in the order they were
 * sent, not by the clock: a session left overnight would otherwise be mostly a flat line.
 */
export const plot = (points: WindowPoint[], frame: Frame) => {
  const last = points.at(-1)?.n ?? 1
  const { top, step } = axisFor(points.reduce((peak, point) => Math.max(peak, point.tokens), 0))
  const inner = frame.width - frame.left - frame.right
  const x = (n: number) => frame.left + (last > 1 ? ((n - 1) / (last - 1)) * inner : inner / 2)
  const y = (tokens: number) => frame.top + (1 - tokens / top) * (frame.height - frame.top)
  const at = points.map((point) => `${x(point.n).toFixed(1)},${y(point.tokens).toFixed(1)}`)
  const line = at.length > 0 ? `M${at.join('L')}` : ''
  const first = points[0]
  const end = points.at(-1)
  const area =
    first && end ? `${line}L${x(end.n).toFixed(1)},${y(0)}L${x(first.n).toFixed(1)},${y(0)}Z` : ''
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step)
  return { x, y, line, area, ticks, top }
}

/** The point whose request sits closest to a horizontal position, for the crosshair. */
export const nearest = (points: WindowPoint[], position: number, x: (n: number) => number) => {
  let best = 0
  for (const [index, point] of points.entries())
    if (Math.abs(x(point.n) - position) < Math.abs(x(points[best]?.n ?? 0) - position)) best = index
  return best
}

/**
 * What the measure holds that nothing on disk can weigh: sealed thinking, images, and the slack of
 * counting characters. Never negative: on a short session the weighing can overshoot the measure.
 */
export const unweighed = (measured: number, holds: WindowHolds) =>
  Math.max(0, measured - holds.parts.reduce((sum, part) => sum + weigh(part.chars), 0))

/** `mcp__server__tool` as the tool and the server it belongs to; any other name as itself. */
export const toolName = (name: string) => {
  const mcp = /^mcp__(.+?)__(.+)$/.exec(name)
  return mcp ? { tool: mcp[2] ?? name, server: mcp[1] ?? null } : { tool: name, server: null }
}

/**
 * The name each MCP server goes by, from the tools the session was offered: a connector's tools
 * are prefixed with its id, and the schema layer is where its name is written beside it.
 */
export const serverNames = (layers: Layer[]) => {
  const names = new Map<string, string>()
  for (const block of layers.flatMap((layer) => layer.blocks)) {
    const { server } = toolName(block.title)
    if (server && block.group) names.set(server, block.group)
  }
  return names
}

/** A layer's blocks under the name they are weighed with, heaviest group first. */
export const groupBlocks = (blocks: LayerBlock[]) => {
  const groups = new Map<string, { name: string; chars: number; blocks: LayerBlock[] }>()
  for (const block of blocks) {
    const name = block.group ?? ''
    const group = groups.get(name) ?? { name, chars: 0, blocks: [] }
    groups.set(name, group)
    group.chars += block.chars
    group.blocks.push(block)
  }
  return [...groups.values()].sort((a, b) => b.chars - a.chars)
}

export type Found = { layer: Layer; block: LayerBlock; hits: number; excerpt: Excerpt }

/** The text around a first match, cut into what comes before it, the match, and what follows. */
export type Excerpt = { before: string; match: string; after: string }

const AROUND = 90

const excerptAt = (text: string, at: number, length: number): Excerpt => {
  const from = Math.max(0, at - AROUND)
  const to = Math.min(text.length, at + length + AROUND)
  const flat = (part: string) => part.replace(/\s+/g, ' ')
  return {
    before: `${from > 0 ? '…' : ''}${flat(text.slice(from, at))}`,
    match: text.slice(at, at + length),
    after: `${flat(text.slice(at + length, to))}${to < text.length ? '…' : ''}`,
  }
}

const countIn = (text: string, needle: string) => {
  let hits = 0
  for (let at = text.indexOf(needle); at !== -1; at = text.indexOf(needle, at + needle.length))
    hits += 1
  return hits
}

/** Every block whose text or title holds `query`, whatever the case, with where it first does. */
export const searchLayers = (layers: Layer[], query: string): Found[] => {
  const needle = query.trim().toLowerCase()
  if (needle.length < 2) return []
  const found: Found[] = []
  for (const layer of layers) {
    for (const block of layer.blocks) {
      const text = block.text.toLowerCase()
      const at = text.indexOf(needle)
      const inTitle = block.title.toLowerCase().includes(needle)
      if (at === -1 && !inTitle) continue
      found.push({
        layer,
        block,
        hits: countIn(text, needle),
        excerpt:
          at === -1
            ? { before: '', match: '', after: block.text.slice(0, AROUND * 2) }
            : excerptAt(block.text, at, needle.length),
      })
    }
  }
  return found
}

export type LayerChange = {
  type: string
  label: string
  /** Characters before and after; zero when the layer is on one side only. */
  before: number
  after: number
  /** The blocks that came, went, or changed size, by title. */
  added: string[]
  removed: string[]
  resized: string[]
}

const byKey = (layer: Layer | undefined) =>
  new Map((layer?.blocks ?? []).map((block) => [block.key, block]))

/**
 * How one session's injected stack differs from another's, layer by layer. What the work pulled in
 * is left out: two sessions never read the same files, and that says nothing about the stack.
 */
export const diffLayers = (before: Layer[], after: Layer[]): LayerChange[] => {
  const stack = (layers: Layer[]) => layers.filter((layer) => layer.group !== 'runtime')
  const old = new Map(stack(before).map((layer) => [layer.type, layer]))
  const now = new Map(stack(after).map((layer) => [layer.type, layer]))
  const changes: LayerChange[] = []
  for (const type of new Set([...old.keys(), ...now.keys()])) {
    const was = byKey(old.get(type))
    const is = byKey(now.get(type))
    const titles = (keys: string[], from: Map<string, LayerBlock>) =>
      keys.map((key) => from.get(key)?.title ?? key)
    const added = [...is.keys()].filter((key) => !was.has(key))
    const removed = [...was.keys()].filter((key) => !is.has(key))
    const resized = [...is.keys()].filter(
      (key) => was.has(key) && was.get(key)?.chars !== is.get(key)?.chars,
    )
    if (added.length + removed.length + resized.length === 0) continue
    changes.push({
      type,
      label: now.get(type)?.label ?? old.get(type)?.label ?? type,
      before: old.get(type)?.chars ?? 0,
      after: now.get(type)?.chars ?? 0,
      added: titles(added, is),
      removed: titles(removed, was),
      resized: titles(resized, is),
    })
  }
  return changes.sort((a, b) => Math.abs(b.after - b.before) - Math.abs(a.after - a.before))
}

/**
 * The session that started last before `id` did. By start rather than by last activity: several
 * sessions of one project can be at work at once, and the one touched most recently says nothing
 * about which stack came before which.
 */
export const previousSession = (sessions: SessionSummary[], id: string) => {
  const started = (session: SessionSummary) => Date.parse(session.startedAt ?? '')
  const mine = sessions.find((session) => session.id === id)
  if (!mine || Number.isNaN(started(mine))) return null
  return (
    sessions
      .filter((session) => started(session) < started(mine))
      .sort((a, b) => started(b) - started(a))[0] ?? null
  )
}
