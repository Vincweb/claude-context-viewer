import type { CleanupPayload, ProjectSummary } from '../shared/types'

/**
 * The projects table, worked out away from the DOM: which folders are on show, how a checkout and
 * its worktrees hang together, and which rows that makes.
 */

/** A checkout and the worktrees made from it: the worktrees load its memory, which is how they
 * name it. A folder whose parent is not itself on show stands on its own. */
export type Group = { lead: ProjectSummary; children: ProjectSummary[] }

const newestIn = (group: Group) =>
  [group.lead, ...group.children].reduce(
    (latest, project) =>
      project.lastActive && project.lastActive > latest ? project.lastActive : latest,
    '',
  )

const byActivity = (a: ProjectSummary, b: ProjectSummary) =>
  (b.lastActive ?? '').localeCompare(a.lastActive ?? '')

export const groupProjects = (projects: ProjectSummary[]): Group[] => {
  const present = new Set(projects.map((project) => project.slug))
  const children = new Map<string, ProjectSummary[]>()
  const leads: ProjectSummary[] = []

  for (const project of projects) {
    const parent = project.parent && present.has(project.parent) ? project.parent : null
    if (parent) children.set(parent, [...(children.get(parent) ?? []), project])
    else leads.push(project)
  }

  return (
    leads
      .map((lead) => ({ lead, children: (children.get(lead.slug) ?? []).sort(byActivity) }))
      // A group is as recent as the most recent thing in it, so work in a worktree floats its
      // checkout up the list rather than leaving it stranded where it was last touched directly.
      .sort((a, b) => newestIn(b).localeCompare(newestIn(a)))
  )
}

export type Row = {
  slug: string
  project: ProjectSummary
  /** A worktree, drawn joined to the checkout above it. */
  tie: boolean
  /** The last row of its group, where the branch drawn down the left stops. */
  last: boolean
  /** For a checkout: how many worktrees hang from it, shown or folded away. */
  worktrees: number
  /** What those worktrees hold between them, so a folded group still says what is in it. */
  inside: { sessions: number; lastActive: string | null }
  open: boolean
}

const NOTHING = { sessions: 0, lastActive: null }

const insideOf = (children: ProjectSummary[]): Row['inside'] => ({
  sessions: children.reduce((sum, child) => sum + child.sessions, 0),
  // Already sorted by activity: the first is the most recent.
  lastActive: children[0]?.lastActive ?? null,
})

/**
 * The order the table is drawn in — a checkout, then the worktrees made from it when its group is
 * open, then the next checkout — flattened, because a row of a table cannot nest inside another.
 */
export const rowsOf = (groups: Group[], isOpen: (slug: string) => boolean): Row[] =>
  groups.flatMap(({ lead, children }) => {
    const open = children.length > 0 && isOpen(lead.slug)
    return [
      {
        slug: lead.slug,
        project: lead,
        tie: false,
        last: !open,
        worktrees: children.length,
        inside: insideOf(children),
        open,
      },
      ...(open ? children : []).map((child, index) => ({
        slug: child.slug,
        project: child,
        tie: true,
        last: index === children.length - 1,
        worktrees: 0,
        inside: NOTHING,
        open: false,
      })),
    ]
  })

/** The folders something was found about: to tidy, a memory that does not add up, an index near
 * its cap. What the "to look at" filter keeps. */
export const needsLook = (found: CleanupPayload | undefined) =>
  new Set(
    found ? [...found.findings, ...found.memory, ...found.nearCap].map((entry) => entry.slug) : [],
  )

export type ProjectChip = 'all' | 'memory' | 'look'

export type Filter = {
  /** What was typed, lower-cased and trimmed. */
  needle: string
  chip: ProjectChip
  /** Throwaway folders of headless runs, hidden unless asked for. */
  transient: boolean
  look: Set<string>
}

export const matches = (project: ProjectSummary, filter: Filter) => {
  if (project.isTransient && !filter.transient) return false
  if (filter.chip === 'memory' && project.memoryFiles === 0) return false
  if (filter.chip === 'look' && !filter.look.has(project.slug)) return false
  return (
    !filter.needle ||
    `${project.label} ${project.cwd ?? project.slug}`.toLowerCase().includes(filter.needle)
  )
}

/** Whether anything narrows the list: then every group is opened, so a match is never folded away. */
export const narrowed = (filter: Filter) => filter.needle !== '' || filter.chip !== 'all'

export type Look = {
  slug: string
  label: string
  /** How many things in its memory do not add up. */
  problems: number
  /** Its `MEMORY.md`, when cut or close to it. */
  index: { lines: number; cut: boolean } | null
}

/** What was found, one line per project: a memory that does not add up and an index near its cap
 * are the same folder to open, so they are said together. Worst first. */
export const looksOf = (found: CleanupPayload): Look[] => {
  const looks = new Map<string, Look>()
  for (const entry of found.memory)
    looks.set(entry.slug, {
      slug: entry.slug,
      label: entry.label,
      problems: entry.total,
      index: null,
    })
  for (const entry of found.nearCap) {
    const known = looks.get(entry.slug)
    const index = { lines: entry.lines, cut: entry.cut }
    if (known) known.index = index
    else looks.set(entry.slug, { slug: entry.slug, label: entry.label, problems: 0, index })
  }
  const weight = (look: Look) => (look.index?.cut ? 1000 : 0) + look.problems
  return [...looks.values()].sort((a, b) => weight(b) - weight(a))
}

/** How well a project answers what was typed: its name first, then its path. Zero is no match. */
const rank = (project: ProjectSummary, needle: string) => {
  const label = project.label.toLowerCase()
  if (label.startsWith(needle)) return 3
  if (label.includes(needle)) return 2
  return (project.cwd ?? project.slug).toLowerCase().includes(needle) ? 1 : 0
}

/**
 * The projects to offer for what was typed, best first. With nothing typed, the most recent ones;
 * a throwaway folder is only ever offered by name. The list comes in most recent first, and a
 * stable sort keeps that order among equals.
 */
export const pickProjects = (projects: ProjectSummary[], query: string, limit = 8) => {
  const needle = query.trim().toLowerCase()
  if (!needle) return projects.filter((project) => !project.isTransient).slice(0, limit)
  return projects
    .map((project) => ({ project, score: rank(project, needle) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.project)
}
