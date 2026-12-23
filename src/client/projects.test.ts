import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { CleanupPayload, ProjectSummary } from '../shared/types'
import {
  groupProjects,
  looksOf,
  matches,
  narrowed,
  needsLook,
  pickProjects,
  rowsOf,
  type Filter,
} from './projects'

const project = (slug: string, more: Partial<ProjectSummary> = {}): ProjectSummary => ({
  slug,
  cwd: `/work/${slug}`,
  cwdExists: true,
  cwdInferred: false,
  label: slug,
  sessions: 1,
  lastActive: '2026-01-01T00:00:00.000Z',
  bytes: 10,
  memoryFiles: 0,
  isWorktree: false,
  parent: null,
  isTransient: false,
  start: null,
  ...more,
})

const all: Filter = { needle: '', chip: 'all', transient: false, look: new Set() }

test('a worktree hangs from its checkout, and the group is as recent as its newest folder', () => {
  const groups = groupProjects([
    project('old', { lastActive: '2026-01-02T00:00:00.000Z' }),
    project('app', { lastActive: '2026-01-01T00:00:00.000Z' }),
    project('app-wt', { parent: 'app', isWorktree: true, lastActive: '2026-01-05T00:00:00.000Z' }),
    project('stray', { parent: 'gone', lastActive: '2025-12-01T00:00:00.000Z' }),
  ])
  assert.deepEqual(
    groups.map((group) => [group.lead.slug, group.children.map((child) => child.slug)]),
    [
      ['app', ['app-wt']],
      ['old', []],
      // Its checkout is not on show: it stands on its own rather than disappearing.
      ['stray', []],
    ],
  )
})

test('worktrees are folded under their checkout until its group is opened', () => {
  const groups = groupProjects([
    project('app'),
    project('one', { parent: 'app' }),
    project('two', { parent: 'app' }),
  ])
  const folded = rowsOf(groups, () => false)
  assert.deepEqual(
    folded.map((row) => [row.slug, row.worktrees, row.last]),
    [['app', 2, true]],
  )
  // Folded away, but not silent: the row says what the worktrees hold between them.
  assert.deepEqual(folded[0]?.inside, { sessions: 2, lastActive: '2026-01-01T00:00:00.000Z' })
  const open = rowsOf(groups, (slug) => slug === 'app')
  assert.deepEqual(
    open.map((row) => [row.slug, row.tie, row.last]),
    [
      ['app', false, false],
      ['one', true, false],
      ['two', true, true],
    ],
  )
})

test('a filter keeps what was typed, what has memory, or what something was found about', () => {
  const found: CleanupPayload = {
    home: '/h',
    findings: [],
    memory: [{ slug: 'crm', cwd: null, label: 'crm', memoryFiles: 2, issues: {}, total: 3 }],
    nearCap: [{ slug: 'app', label: 'app', lines: 190, cut: false }],
  }
  const look = needsLook(found)
  assert.deepEqual([...look].sort(), ['app', 'crm'])
  assert.deepEqual([...needsLook(undefined)], [])

  const app = project('app', { memoryFiles: 3 })
  const tmp = project('tmp', { isTransient: true })
  assert.equal(matches(app, all), true)
  assert.equal(matches(tmp, all), false)
  assert.equal(matches(tmp, { ...all, transient: true }), true)
  assert.equal(matches(project('bare'), { ...all, chip: 'memory' }), false)
  assert.equal(matches(app, { ...all, chip: 'look', look }), true)
  assert.equal(matches(project('fine'), { ...all, chip: 'look', look }), false)
  assert.equal(matches(app, { ...all, needle: 'work/app' }), true)
  assert.equal(matches(app, { ...all, needle: 'crm' }), false)

  assert.equal(narrowed(all), false)
  assert.equal(narrowed({ ...all, needle: 'a' }), true)
  assert.equal(narrowed({ ...all, chip: 'look' }), true)
})

test('one line per project to look at, a cut index first', () => {
  const looks = looksOf({
    home: '/h',
    findings: [],
    memory: [
      { slug: 'crm', cwd: null, label: 'crm', memoryFiles: 9, issues: {}, total: 7 },
      { slug: 'app', cwd: null, label: 'app', memoryFiles: 2, issues: {}, total: 1 },
    ],
    nearCap: [
      { slug: 'app', label: 'app', lines: 240, cut: true },
      { slug: 'repo-x', label: 'repo-x', lines: 170, cut: false },
    ],
  })
  assert.deepEqual(looks, [
    { slug: 'app', label: 'app', problems: 1, index: { lines: 240, cut: true } },
    { slug: 'crm', label: 'crm', problems: 7, index: null },
    { slug: 'repo-x', label: 'repo-x', problems: 0, index: { lines: 170, cut: false } },
  ])
})

test('the palette offers the most recent projects, then the best match for what is typed', () => {
  const projects = [
    project('tmp-run', { isTransient: true }),
    project('crm-api'),
    project('app'),
    project('api', { cwd: '/work/services/api' }),
    project('site', { cwd: '/work/api-docs/site' }),
  ]
  assert.deepEqual(
    pickProjects(projects, '', 2).map((one) => one.slug),
    ['crm-api', 'app'],
  )
  // A name that starts with it, then one that holds it, then a path that does.
  assert.deepEqual(
    pickProjects(projects, ' API ').map((one) => one.slug),
    ['api', 'crm-api', 'site'],
  )
  assert.deepEqual(
    pickProjects(projects, 'tmp').map((one) => one.slug),
    ['tmp-run'],
  )
  assert.deepEqual(pickProjects(projects, 'nothing'), [])
})
