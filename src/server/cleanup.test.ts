import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { MemoryReport, ProjectSummary } from '../shared/types'
import { findCleanup, findIndexNearCap, findMemoryIssues, readOnce } from './cleanup'
import { fixture } from './testing'

const NOW = Date.parse('2026-12-09T00:00:00Z')

const project = (slug: string, over: Partial<ProjectSummary>): ProjectSummary => ({
  slug,
  cwd: null,
  cwdExists: false,
  cwdInferred: false,
  label: slug,
  sessions: 1,
  lastActive: '2026-12-08T00:00:00Z',
  bytes: 10,
  memoryFiles: 0,
  isWorktree: false,
  parent: null,
  isTransient: false,
  start: null,
  ...over,
})

const memory = (name: string) => `---\nname: ${name}\n---\nbody\n`

const home = fixture({
  'projects/-Users-me-old/memory/MEMORY.md': '',
  'projects/-Users-me-old/memory/a.md': memory('a'),
  'projects/-Users-me-old/memory/b.md': memory('b'),
  'projects/-Users-me-copy/memory/a.md': memory('a'),
  'projects/-Users-me-copy/memory/b.md': memory('b'),
  'projects/-Users-me-copy/memory/c.md': memory('c'),
})

const projects = [
  project('-Users-me-empty', { sessions: 0 }),
  project('-Users-me-app-worktrees-x', { cwd: '/Users/me/app-worktrees/x', isWorktree: true }),
  project('-Users-me-repo', { cwd: '/Users/me/repo', memoryFiles: 2 }),
  project('-Users-me-code-repo', { cwd: '/Users/me/code/repo', cwdExists: true }),
  project('-Users-me-lost', { cwd: '/Users/me/lost' }),
  project('-Users-me-wt-idle', {
    cwd: '/Users/me/wt/idle',
    cwdExists: true,
    isWorktree: true,
    lastActive: '2026-11-01T00:00:00Z',
  }),
  project('-Users-me-wt-busy', {
    cwd: '/Users/me/wt/busy',
    cwdExists: true,
    isWorktree: true,
    lastActive: '2026-11-01T00:00:00Z',
  }),
  project('-Users-me-old', { sessions: 0, memoryFiles: 2, cwd: '/Users/me/old', cwdExists: true }),
  project('-Users-me-copy', {
    sessions: 0,
    memoryFiles: 3,
    cwd: '/Users/me/copy',
    cwdExists: true,
  }),
]

const safe = {
  branch: null,
  detached: true,
  changed: 0,
  untracked: 0,
  unpushed: 0,
  lastCommit: null,
}
const found = findCleanup(
  home,
  projects,
  {
    '-Users-me-wt-idle': { ...safe, safe: true },
    '-Users-me-wt-busy': { ...safe, changed: 2, safe: false },
  },
  NOW,
)
const kindOf = (slug: string) => found.filter((one) => one.slug === slug).map((one) => one.kind)

test('each leftover is named for what it is', () => {
  assert.deepEqual(kindOf('-Users-me-empty'), ['empty'])
  assert.deepEqual(kindOf('-Users-me-app-worktrees-x'), ['worktree-gone'])
  assert.deepEqual(kindOf('-Users-me-lost'), ['folder-gone'])
  assert.deepEqual(kindOf('-Users-me-code-repo'), [])
})

test('a gone repository with memory points to the same repository at its new path', () => {
  const moved = found.find((one) => one.slug === '-Users-me-repo')
  assert.equal(moved?.kind, 'moved')
  assert.equal(moved?.target?.slug, '-Users-me-code-repo')
})

test('only an idle worktree git calls safe is offered for removal', () => {
  assert.deepEqual(kindOf('-Users-me-wt-idle'), ['stale-worktree'])
  assert.deepEqual(kindOf('-Users-me-wt-busy'), [])
})

test('two memory folders holding the same memories are flagged as copies', () => {
  const copy = found.find((one) => one.kind === 'duplicate-memory')
  assert.deepEqual(copy?.shared, ['a', 'b'])
  assert.ok(copy && [copy.slug, copy.target?.slug].sort().join() === '-Users-me-copy,-Users-me-old')
})

test('memory problems are counted per project, worst first, clean ones left out', () => {
  const report = (kinds: MemoryReport['issues'][number]['kind'][]) =>
    ({ issues: kinds.map((kind) => ({ kind, file: 'a.md', detail: '' })) }) as MemoryReport
  const reports: Record<string, MemoryReport> = {
    one: report(['orphan']),
    two: report(['orphan', 'broken-link', 'orphan']),
    clean: report([]),
  }
  const found = findMemoryIssues(
    [
      project('one', { memoryFiles: 2 }),
      project('two', { memoryFiles: 3 }),
      project('clean', { memoryFiles: 1 }),
      project('none', { memoryFiles: 0 }),
    ],
    (slug) => reports[slug] ?? null,
  )
  assert.deepEqual(
    found.map((entry) => [entry.slug, entry.total, entry.issues]),
    [
      ['two', 3, { orphan: 2, 'broken-link': 1 }],
      ['one', 1, { orphan: 1 }],
    ],
  )
})

test('an index cut by its cap, or four fifths of the way there, is worth a look', () => {
  const report = (lines: number, loadedLines: number, cutBy: 'lines' | null) =>
    ({ index: { lines, loadedLines, cutBy } }) as MemoryReport
  const reports: Record<string, MemoryReport> = {
    cut: report(240, 200, 'lines'),
    near: report(160, 160, null),
    short: report(40, 40, null),
    bare: { index: null } as MemoryReport,
  }
  const found = findIndexNearCap(
    [
      project('cut', { memoryFiles: 9 }),
      project('near', { memoryFiles: 5 }),
      project('short', { memoryFiles: 2 }),
      project('bare', { memoryFiles: 1 }),
      project('tmp', { memoryFiles: 3, isTransient: true }),
    ],
    (slug) => reports[slug] ?? reports.cut ?? null,
  )
  assert.deepEqual(found, [
    { slug: 'cut', label: 'cut', lines: 240, cut: true },
    { slug: 'near', label: 'near', lines: 160, cut: false },
  ])
})

test('a memory folder is read once, however many walks ask for it', () => {
  const asked: string[] = []
  const read = readOnce((slug: string) => {
    asked.push(slug)
    return slug === 'empty' ? null : slug.length
  })
  assert.equal(read('app'), 3)
  assert.equal(read('app'), 3)
  // No memory folder is an answer too, and is not asked for again.
  assert.equal(read('empty'), null)
  assert.equal(read('empty'), null)
  assert.deepEqual(asked, ['app', 'empty'])
})
