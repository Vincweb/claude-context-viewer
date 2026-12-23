import fs from 'fs'
import path from 'path'
import type {
  CleanupFinding,
  CleanupMemory,
  IndexNearCap,
  MemoryReport,
  ProjectSummary,
  WorktreeGit,
} from '../shared/types'
import { INDEX_MAX_LINES } from './memory'
import { encodePath, projectsHome } from './paths'

/** A worktree untouched for this long, and safe to remove, is offered for removal. */
export const STALE_WORKTREE_DAYS = 14

/** Two memory folders sharing at least this share of the smaller one's memories are copies. */
const DUPLICATE_SHARE = 0.5

const DAY_MS = 24 * 60 * 60 * 1000

/** The memories in a folder, by the name a link would use: the frontmatter `name`, else the file. */
const memoryNames = (home: string, slug: string) => {
  const dir = path.join(projectsHome(home), slug, 'memory')
  let entries: string[]
  try {
    entries = fs.readdirSync(dir)
  } catch {
    return { names: new Set<string>(), newest: 0 }
  }
  const names = new Set<string>()
  let newest = 0
  for (const entry of entries) {
    if (!entry.endsWith('.md') || entry.toUpperCase() === 'MEMORY.MD') continue
    const file = path.join(dir, entry)
    try {
      newest = Math.max(newest, fs.statSync(file).mtimeMs)
      const head = fs.readFileSync(file, 'utf8').slice(0, 2000)
      const name = /^name:\s*(.+)$/m
        .exec(head)?.[1]
        ?.trim()
        .replace(/^['"]|['"]$/g, '')
      names.add(name ?? entry.replace(/\.md$/, ''))
    } catch {
      // A file that vanished between the listing and the read is simply not counted.
    }
  }
  return { names, newest }
}

/**
 * Where a repository whose folder is gone probably went: another project whose directory still
 * exists and ends in the same name. A guess, and offered as one — the page never moves anything.
 */
const movedTo = (project: ProjectSummary, all: ProjectSummary[]) => {
  const name = project.cwd ? encodePath(path.basename(project.cwd)) : null
  const candidates = all.filter(
    (other) =>
      other.slug !== project.slug &&
      other.cwdExists &&
      other.cwd &&
      !other.isWorktree &&
      (name
        ? encodePath(path.basename(other.cwd)) === name
        : project.slug.endsWith(`-${encodePath(path.basename(other.cwd))}`)),
  )
  // Only an unambiguous match is worth offering.
  return candidates.length === 1 ? (candidates[0] ?? null) : null
}

const base = (project: ProjectSummary) => ({
  slug: project.slug,
  cwd: project.cwd,
  label: project.label,
  sessions: project.sessions,
  memoryFiles: project.memoryFiles,
  bytes: project.bytes,
  lastActive: project.lastActive,
  target: null,
  shared: [],
})

/**
 * What in a Claude folder is probably no longer needed, and what to do about each piece. Read
 * only: every finding is a suggestion the page turns into a prompt for the person to run.
 */
export const findCleanup = (
  home: string,
  projects: ProjectSummary[],
  git: Record<string, WorktreeGit>,
  now = Date.now(),
): CleanupFinding[] => {
  const findings: CleanupFinding[] = []

  for (const project of projects) {
    if (project.isTransient) continue
    const gone = !project.cwdExists
    if (project.sessions === 0 && project.memoryFiles === 0) {
      findings.push({ ...base(project), kind: 'empty' })
      continue
    }
    if (!gone) {
      const state = git[project.slug]
      const idle = project.lastActive ? now - Date.parse(project.lastActive) : 0
      if (project.isWorktree && state?.safe && idle > STALE_WORKTREE_DAYS * DAY_MS)
        findings.push({ ...base(project), kind: 'stale-worktree' })
      continue
    }
    if (project.isWorktree) {
      findings.push({ ...base(project), kind: 'worktree-gone' })
      continue
    }
    const target = movedTo(project, projects)
    if (target && project.memoryFiles > 0)
      findings.push({
        ...base(project),
        kind: 'moved',
        target: { slug: target.slug, cwd: target.cwd },
      })
    else findings.push({ ...base(project), kind: 'folder-gone' })
  }

  // Copies of one memory under two folders, typically a repository renamed or moved mid-project.
  const withMemory = projects.filter((project) => project.memoryFiles > 0)
  const read = new Map(withMemory.map((project) => [project.slug, memoryNames(home, project.slug)]))
  for (const [index, one] of withMemory.entries()) {
    for (const other of withMemory.slice(index + 1)) {
      const a = read.get(one.slug)
      const b = read.get(other.slug)
      if (!a || !b) continue
      const shared = [...a.names].filter((name) => b.names.has(name))
      const smaller = Math.min(a.names.size, b.names.size)
      if (smaller === 0 || shared.length / smaller < DUPLICATE_SHARE) continue
      // The older copy is the one to fold into the newer and retire.
      const [older, newer] = a.newest <= b.newest ? [one, other] : [other, one]
      findings.push({
        ...base(older),
        kind: 'duplicate-memory',
        target: { slug: newer.slug, cwd: newer.cwd },
        shared: shared.sort(),
      })
    }
  }

  return findings
}

/**
 * Every project whose memory does not add up, with how many problems of each kind, worst first.
 * Only counted here: the memory tab lists them and holds the prompt that fixes them.
 */
export const findMemoryIssues = (
  projects: ProjectSummary[],
  read: (slug: string) => MemoryReport | null,
): CleanupMemory[] =>
  projects
    .filter((project) => !project.isTransient && project.memoryFiles > 0)
    .flatMap((project) => {
      const report = read(project.slug)
      if (!report || report.issues.length === 0) return []
      const issues: CleanupMemory['issues'] = {}
      for (const issue of report.issues) issues[issue.kind] = (issues[issue.kind] ?? 0) + 1
      return [
        {
          slug: project.slug,
          cwd: project.cwd,
          label: project.label,
          memoryFiles: project.memoryFiles,
          issues,
          total: report.issues.length,
        },
      ]
    })
    .sort((a, b) => b.total - a.total)

/**
 * A reader that reads each project once. The two walks below go over the same memory folders, and
 * reading one means opening every file in it.
 */
export const readOnce = <T>(read: (slug: string) => T) => {
  const seen = new Map<string, T>()
  return (slug: string) => {
    let found = seen.get(slug)
    if (found === undefined) {
      found = read(slug)
      seen.set(slug, found)
    }
    return found
  }
}

/** From this share of the line cap up, an index is worth a look before it is cut. */
const NEAR = 0.8

/**
 * Every project whose `MEMORY.md` is cut, or close to being: past the cap the file still looks
 * whole on disk, and what a session never sees is found out no other way.
 */
export const findIndexNearCap = (
  projects: ProjectSummary[],
  read: (slug: string) => MemoryReport | null,
): IndexNearCap[] =>
  projects
    .filter((project) => !project.isTransient && project.memoryFiles > 0)
    .flatMap((project) => {
      const index = read(project.slug)?.index
      if (!index || !(index.cutBy || index.loadedLines >= INDEX_MAX_LINES * NEAR)) return []
      return [{ slug: project.slug, label: project.label, lines: index.lines, cut: !!index.cutBy }]
    })
