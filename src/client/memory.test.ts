import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { MemoryFile, MemoryReport } from '../shared/types'
import { issuesByFile, keeps, kindsOf } from './memory'

const file = (name: string, kind: string | null = 'project'): MemoryFile => ({
  file: `${name}.md`,
  name,
  description: null,
  kind,
  chars: 100,
  links: [],
  body: '',
  origin: null,
})

const report = (files: MemoryFile[], issues: MemoryReport['issues']): MemoryReport => ({
  root: '/h/projects/app/memory',
  sharedWith: null,
  index: null,
  files,
  issues,
  chars: 0,
})

test('a problem sits on the memory it is about, and the rest belong to the index', () => {
  const memory = report(
    [file('use-pnpm'), file('deploys')],
    [
      { kind: 'orphan', file: 'deploys.md', detail: 'no line in MEMORY.md' },
      { kind: 'broken-link', file: 'deploys.md', detail: '[[release_train]]' },
      { kind: 'dead-index', file: 'MEMORY.md', detail: 'old-note.md' },
    ],
  )
  const { byFile, index } = issuesByFile(memory)
  assert.deepEqual(
    byFile.get('deploys.md')?.map((issue) => issue.kind),
    ['orphan', 'broken-link'],
  )
  assert.equal(byFile.has('use-pnpm.md'), false)
  assert.deepEqual(
    index.map((issue) => issue.detail),
    ['old-note.md'],
  )
})

test('types come in the order Claude Code names them, untyped last', () => {
  const files = [
    file('a', null),
    file('b', 'reference'),
    file('c', 'user'),
    file('d', 'note'),
    file('e', 'user'),
    file('f', 'feedback'),
  ]
  assert.deepEqual(kindsOf(files), [
    { kind: 'user', count: 2 },
    { kind: 'feedback', count: 1 },
    { kind: 'reference', count: 1 },
    { kind: 'note', count: 1 },
    { kind: '', count: 1 },
  ])
})

test('a filter keeps everything, what has a problem, or one type', () => {
  const pnpm = file('use-pnpm', 'feedback')
  const bare = file('bare', null)
  const byFile = new Map([['bare.md', [{ kind: 'no-type' as const, file: 'bare.md', detail: '' }]]])
  assert.equal(keeps('all', pnpm, byFile), true)
  assert.equal(keeps('fix', pnpm, byFile), false)
  assert.equal(keeps('fix', bare, byFile), true)
  assert.equal(keeps('kind:feedback', pnpm, byFile), true)
  assert.equal(keeps('kind:feedback', bare, byFile), false)
  assert.equal(keeps('kind:', bare, byFile), true)
})
