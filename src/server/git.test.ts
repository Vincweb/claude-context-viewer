import assert from 'node:assert/strict'
import { execFileSync } from 'child_process'
import fs from 'fs'
import path from 'path'
import { test } from 'node:test'
import { readWorktreeGit } from './git'
import { fixture } from './testing'

const root = fixture({})
const run = (cwd: string, ...args: string[]) =>
  execFileSync('git', args, {
    cwd,
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: 't',
      GIT_AUTHOR_EMAIL: 't@t',
      GIT_COMMITTER_NAME: 't',
      GIT_COMMITTER_EMAIL: 't@t',
    },
  })

const remote = path.join(root, 'remote.git')
const work = path.join(root, 'work')
run(root, 'init', '-q', '--bare', remote)
run(root, 'clone', '-q', remote, work)
fs.writeFileSync(path.join(work, 'a.txt'), 'a')
run(work, 'add', '.')
run(work, 'commit', '-qm', 'a')
run(work, 'push', '-q', 'origin', 'HEAD')

test('a clean checkout whose commits are all on a remote is safe to remove', async () => {
  const state = await readWorktreeGit(work)
  assert.deepEqual([state.changed, state.untracked, state.unpushed, state.safe], [0, 0, 0, true])
})

test('an untracked file, a change or an unpushed commit makes it unsafe', async () => {
  fs.writeFileSync(path.join(work, 'new.txt'), 'n')
  assert.equal((await readWorktreeGit(work)).untracked, 1)
  fs.writeFileSync(path.join(work, 'a.txt'), 'changed')
  const dirty = await readWorktreeGit(work)
  assert.equal(dirty.changed, 1)
  assert.equal(dirty.safe, false)
  run(work, 'add', '.')
  run(work, 'commit', '-qm', 'b')
  const ahead = await readWorktreeGit(work)
  assert.deepEqual([ahead.changed, ahead.unpushed, ahead.safe], [0, 1, false])
})

test('a directory git cannot read is never called safe', async () => {
  const state = await readWorktreeGit(path.join(root, 'nowhere'))
  assert.equal(state.safe, false)
  assert.equal(state.changed, null)
})
