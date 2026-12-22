import type { MemoryFile, MemoryIssue, MemoryReport } from '../shared/types'

/**
 * The memory tab, worked out away from the DOM: which problem belongs on which row, which types
 * the memories carry, and what a filter keeps.
 */

/** A filter on the list: everything, what has a problem, or one type — `kind:` then its name, and
 * `kind:` alone for the memories that carry none. */
export type MemoryChip = 'all' | 'fix' | `kind:${string}`

/**
 * The problems found, by the memory they are about. Those naming a file that is not on the list
 * are about `MEMORY.md` itself: an entry leading nowhere, or the index cut by its cap.
 */
export const issuesByFile = (memory: MemoryReport) => {
  const listed = new Set(memory.files.map((file) => file.file))
  const byFile = new Map<string, MemoryIssue[]>()
  const index: MemoryIssue[] = []
  for (const issue of memory.issues) {
    if (!listed.has(issue.file)) index.push(issue)
    else byFile.set(issue.file, [...(byFile.get(issue.file) ?? []), issue])
  }
  return { byFile, index }
}

/** The four types Claude Code writes, in the order its own instructions give them. */
const KNOWN = ['user', 'feedback', 'project', 'reference']

const place = (kind: string) => {
  const at = KNOWN.indexOf(kind)
  // Untyped last, an unknown type just before it.
  return kind === '' ? KNOWN.length + 1 : at === -1 ? KNOWN.length : at
}

/** The types these memories carry, with how many of each. A memory with none counts under `''`. */
export const kindsOf = (files: MemoryFile[]) => {
  const counts = new Map<string, number>()
  for (const file of files) counts.set(file.kind ?? '', (counts.get(file.kind ?? '') ?? 0) + 1)
  return [...counts]
    .map(([kind, count]) => ({ kind, count }))
    .sort((a, b) => place(a.kind) - place(b.kind) || a.kind.localeCompare(b.kind))
}

export const keeps = (chip: MemoryChip, file: MemoryFile, byFile: Map<string, MemoryIssue[]>) => {
  if (chip === 'all') return true
  if (chip === 'fix') return byFile.has(file.file)
  return (file.kind ?? '') === chip.slice('kind:'.length)
}
