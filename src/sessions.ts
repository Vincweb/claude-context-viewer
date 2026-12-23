import fs from 'fs'
import path from 'path'
import type { Options } from './args'
import { en } from './client/i18n/en'
import { projectOrFail } from './commands'
import type {
  MeasuredWindow,
  ProjectSummary,
  SessionPayload,
  SessionSummary,
  WindowHolds,
} from './shared/types'
import { readSession, readSessions, scanProjects } from './server/scan'
import { bar, compact, fail, fit, kTokens, out, pad, paint, printJson, spark, table } from './term'

/**
 * The commands about sessions: the list of a project's, and one of them weighed. Both lead with
 * the window the API measured, the one figure here that is not an estimate.
 */

const firstLine = (session: SessionSummary) =>
  session.title ?? session.firstPrompt?.split('\n')[0] ?? session.id

/** A moment as a terminal sorts it: `2026-03-01 14:05`, in the machine's own time zone. */
const stamp = (iso: string | null) => {
  const date = iso ? new Date(iso) : null
  if (!date || Number.isNaN(date.getTime())) return '—'
  const two = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())} ${two(date.getHours())}:${two(date.getMinutes())}`
}

// ── sessions ───────────────────────────────────────────────────────────────────────────────────

const sessionRow = (session: SessionSummary, widest: number, room: number) => {
  const { window } = session
  return [
    session.id.slice(0, 8),
    stamp(session.lastActive),
    window ? `${bar(window.now / widest, 8)} ${compact(window.now)}` : '—',
    window ? compact(window.peak) : '—',
    window?.compactions ? `×${window.compactions}` : '—',
    fit(firstLine(session), room),
  ]
}

export const sessions = (options: Options) => {
  const project = projectOrFail(options)
  if (!project) return 2
  const list = readSessions(options.home, project.slug, true) ?? []
  if (options.json) {
    printJson({ project: project.label, slug: project.slug, sessions: list })
    return 0
  }
  out(`${paint('bold', project.label)}  ${project.cwd ?? project.slug}`)
  if (list.length === 0) {
    out('no session recorded')
    return 0
  }
  const widest = Math.max(...list.map((session) => session.window?.peak ?? 0), 1)
  // What the fixed columns take, so a title is cut where the terminal ends rather than wrapped.
  const room = Math.max(24, (process.stdout.columns || 110) - 58)
  const [header, ...rows] = table([
    ['ID', 'LAST ACTIVE', 'WINDOW', 'PEAK', 'COMPACTED', 'TITLE'],
    ...list.map((session) => sessionRow(session, widest, room)),
  ])
  out()
  out(paint('dim', header ?? ''))
  for (const row of rows) out(row)
  out()
  out(
    paint(
      'dim',
      'WINDOW and PEAK are tokens the API measured, at the last request and at the fullest.',
    ),
  )
  out(paint('dim', 'One session in full: claude-context-viewer context <id>'))
  return 0
}

// ── context ────────────────────────────────────────────────────────────────────────────────────

const GROUP_ORDER = ['system', 'instructions', 'capabilities', 'session', 'runtime'] as const

/** Every session whose id starts with `wanted`, across all projects: an id is unique among them. */
const sessionsStarting = (home: string, projects: ProjectSummary[], wanted: string) =>
  projects.flatMap((project) => {
    let names: string[]
    try {
      names = fs.readdirSync(path.join(home, 'projects', project.slug))
    } catch {
      return []
    }
    return names
      .filter((name) => name.endsWith('.jsonl') && name.startsWith(wanted))
      .map((name) => ({ slug: project.slug, id: name.slice(0, -'.jsonl'.length) }))
  })

/** The session `context` is asked about: the one an id or its start names, else the newest. */
const sessionFor = (options: Options): SessionPayload | number => {
  const projects = scanProjects(options.home)
  const wanted = options.args[0]
  if (wanted) {
    const hits = sessionsStarting(options.home, projects, wanted)
    if (hits.length > 1)
      return fail(
        `${wanted} is the start of ${hits.length} sessions — give more of the id: ${hits
          .slice(0, 4)
          .map((hit) => hit.id.slice(0, wanted.length + 6))
          .join(', ')}`,
      )
    const [hit] = hits
    const payload = hit ? readSession(options.home, hit.slug, hit.id) : null
    return (
      payload ?? fail(`no session ${wanted} — a session is named by its id, or the start of it`)
    )
  }
  const project = projectOrFail(options)
  if (!project) return 2
  const newest = readSessions(options.home, project.slug)?.[0]
  if (!newest) return fail(`${project.label} has no session`)
  return (
    readSession(options.home, project.slug, newest.id) ??
    fail(`could not read session ${newest.id}`)
  )
}

const printWindow = (window: MeasuredWindow) => {
  // Rounded down: 99.6 % read from the cache is not all of it.
  const cached = Math.floor((window.cached / window.now) * 100)
  out(paint('bold', 'Window, measured by the API'))
  out(
    `  ${paint('bold', compact(window.now))} tokens at the last request, ${cached} % read from cache`,
  )
  out(
    `  peak ${compact(window.peak)} · first request ${compact(window.start)} · ${window.requests} requests · ${window.compactions} ${en.session.window.compactions(window.compactions)}`,
  )
  if (window.points.length > 1)
    out(`  ${paint('clay', spark(window.points.map((point) => point.tokens)))}`)
  if (window.drops.at(-1)?.after === null)
    out(paint('dim', '  compacted since that request: the next one starts lower'))
}

/** What fills the window now, top to bottom, then what the measure holds beyond the weighing. */
const printHolds = (holds: WindowHolds, measured: number | null) => {
  const weights = holds.parts.map((part) => Math.round(part.chars / 4))
  const rest = measured === null ? 0 : Math.max(0, measured - weights.reduce((a, b) => a + b, 0))
  const widest = Math.max(rest, ...weights, 1)
  out(paint('bold', 'What it holds now') + paint('dim', '  weighed: characters ÷ 4'))
  holds.parts.forEach((part, index) => {
    const weight = weights[index] ?? 0
    const count = part.count > 1 ? paint('dim', `  ×${part.count}`) : ''
    out(
      `  ${pad(en.session.holds.parts[part.kind], 24)} ${bar(weight / widest, 16)} ${`≈${compact(weight)}`.padEnd(8)}${count}`.trimEnd(),
    )
  })
  if (rest > 0)
    out(
      `  ${pad(en.session.holds.unweighed, 24)} ${bar(rest / widest, 16)} ${pad(compact(rest), 8)}${paint('dim', '  sealed thinking, images, weighing slack')}`,
    )
}

const printLayers = (payload: SessionPayload) => {
  const fold = payload.current ?? { layers: payload.layers, chars: payload.chars }
  out(
    paint('bold', 'The injected stack, layer by layer') +
      (payload.current
        ? paint('dim', `  since the last of ${payload.compactions.length} compactions`)
        : ''),
  )
  for (const group of GROUP_ORDER) {
    const layers = fold.layers.filter((layer) => layer.group === group)
    if (layers.length === 0) continue
    const chars = layers.reduce((sum, layer) => sum + layer.chars, 0)
    out(`  ${pad(group, 14)} ≈${kTokens(chars)}`)
    for (const layer of [...layers].sort((a, b) => b.chars - a.chars))
      out(
        `    ${pad(layer.label, 40)} ≈${kTokens(layer.chars)}${layer.occurrences > 1 ? paint('dim', ` ×${layer.occurrences}`) : ''}`,
      )
  }
  out(`  ${pad('total', 14)} ≈${kTokens(fold.chars)}`)
}

export const context = (options: Options) => {
  const payload = sessionFor(options)
  if (typeof payload === 'number') return payload
  if (options.json) {
    printJson(payload)
    return 0
  }
  const s = payload.session
  out(paint('bold', fit(firstLine(s), 100)))
  out(paint('dim', `${payload.cwd ?? payload.slug} · ${s.id} · ${s.cliVersion ?? '?'}`))
  out()
  if (payload.window) {
    printWindow(payload.window)
    out()
  }
  // Stopped on a compaction: the last measure is of a window that is gone, so nothing is compared.
  const compacted = payload.window?.drops.at(-1)?.after === null
  printHolds(payload.holds, compacted ? null : (payload.window?.now ?? null))
  out()
  printLayers(payload)
  if (payload.api?.latest) {
    const system = payload.api.latest.system.reduce((sum, block) => sum + block.chars, 0)
    const tools = payload.api.latest.tools.reduce((sum, tool) => sum + tool.chars, 0)
    out()
    out(
      `Last request: ${payload.api.last?.model ?? '?'}, system prompt ≈${kTokens(system)}, ${payload.api.latest.tools.length} tools ≈${kTokens(tools)}`,
    )
  }
  return 0
}
