import { execFile } from 'child_process'
import type { ProjectSummary, WorktreeGit } from '../shared/types'

/** One git call can hang on a network filesystem or a huge tree; none is worth waiting longer. */
const GIT_TIMEOUT_MS = 8000

/** Worktrees are checked a few at a time: each status walks a whole checkout. */
const CONCURRENCY = 4

/**
 * Runs git in `cwd` without a shell — the directory comes from a transcript — and without taking
 * the index lock, which a session working in that worktree may be holding at the same moment.
 */
const git = (cwd: string, args: string[]) =>
  new Promise<string | null>((resolve) => {
    execFile(
      'git',
      ['--no-optional-locks', ...args],
      { cwd, timeout: GIT_TIMEOUT_MS, maxBuffer: 8 * 1024 * 1024 },
      (error, stdout) => resolve(error ? null : stdout),
    )
  })

/**
 * What would be lost by removing one worktree. `safe` is deliberately narrow: nothing changed,
 * nothing untracked, no commit that is not on some remote, and every question answered. Anything
 * git could not tell counts against it.
 */
export const readWorktreeGit = async (cwd: string): Promise<WorktreeGit> => {
  const [status, branch, unpushed, last] = await Promise.all([
    git(cwd, ['status', '--porcelain=v1', '-z', '--untracked-files=normal']),
    git(cwd, ['rev-parse', '--abbrev-ref', 'HEAD']),
    git(cwd, ['rev-list', '--count', 'HEAD', '--not', '--remotes']),
    git(cwd, ['log', '-1', '--format=%cI']),
  ])
  const entries = status === null ? null : status.split('\0').filter(Boolean)
  // With -z a rename carries its source as the next entry, which is not a change of its own.
  const lines = entries?.filter((entry) => /^[ MADRCU?!]{2} /.test(entry)) ?? null
  const untracked = lines ? lines.filter((line) => line.startsWith('??')).length : null
  const changed = lines && untracked !== null ? lines.length - untracked : null
  const ahead = unpushed === null ? null : Number.parseInt(unpushed.trim(), 10)
  const name = branch?.trim() ?? null
  return {
    branch: name === 'HEAD' ? null : name,
    detached: name === 'HEAD',
    changed,
    untracked,
    unpushed: ahead !== null && Number.isFinite(ahead) ? ahead : null,
    lastCommit: last?.trim() || null,
    safe: changed === 0 && untracked === 0 && ahead === 0,
  }
}

/** Every worktree asked for, a few at a time, keyed by its directory. */
export const readWorktreesGit = async (dirs: string[]) => {
  const result: Record<string, WorktreeGit> = {}
  let next = 0
  const worker = async () => {
    while (next < dirs.length) {
      const dir = dirs[next++]
      if (dir) result[dir] = await readWorktreeGit(dir)
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker))
  return result
}

/**
 * The git state of every worktree in a scan still on disk, keyed by project folder. Only
 * directories the scan read from a transcript reach git; nothing comes from the URL.
 */
export const readProjectsGit = async (projects: ProjectSummary[]) => {
  const worktrees = projects.filter(
    (project) => project.isWorktree && project.cwdExists && project.cwd,
  )
  const states = await readWorktreesGit(worktrees.map((project) => project.cwd ?? ''))
  const bySlug: Record<string, WorktreeGit> = {}
  for (const project of worktrees) {
    const state = project.cwd ? states[project.cwd] : undefined
    if (state) bySlug[project.slug] = state
  }
  return bySlug
}
