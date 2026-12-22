import assert from 'node:assert/strict'
import path from 'path'
import { test } from 'node:test'
import type { ProjectSummary } from './shared/types'
import { findProject } from './commands'
import { fixture } from './server/testing'

const root = fixture({ 'app/src/index.ts': '', 'other/x': '' })

const project = (slug: string, cwd: string | null, label: string): ProjectSummary => ({
  slug,
  cwd,
  cwdExists: !!cwd,
  cwdInferred: false,
  label,
  sessions: 1,
  lastActive: null,
  bytes: 0,
  memoryFiles: 0,
  isWorktree: false,
  parent: null,
  isTransient: false,
  start: null,
})

const projects = [
  project('-root', root, 'root'),
  project('-root-app', path.join(root, 'app'), 'app'),
  project('-gone', null, 'gone'),
]

test('a directory inside a project resolves to the deepest project holding it', () => {
  assert.equal(findProject(projects, path.join(root, 'app', 'src'))?.slug, '-root-app')
  assert.equal(findProject(projects, path.join(root, 'other'))?.slug, '-root')
})

test('a folder name or a project name works too, and nothing matching is null', () => {
  assert.equal(findProject(projects, '-gone')?.label, 'gone')
  assert.equal(findProject(projects, 'app')?.slug, '-root-app')
  assert.equal(findProject(projects, 'nothing-like-it'), null)
})
