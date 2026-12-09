import assert from 'node:assert/strict'
import path from 'node:path'
import { test } from 'node:test'
import { globToRegExp, readInstructionSources, rulePaths } from './instructions'
import { fixture } from './testing'

/** The fixture is both the Claude Code folder and the project, unless told otherwise. */
const read = (cwd: string, home = cwd) =>
  readInstructionSources({ home, cwd, memoryIndex: null, seen: new Map() })

const find = (cwd: string, label: string, home = cwd) =>
  read(cwd, home).sources.find((source) => source.label === label)

const withAgents = fixture({ 'AGENTS.md': '# Agents\n' })
const withBoth = fixture({ 'AGENTS.md': '# Agents\n', 'CLAUDE.md': '# Claude\n' })
const withLocalOnly = fixture({ 'AGENTS.md': '# Agents\n', 'CLAUDE.local.md': '# Mine\n' })

test('an AGENTS.md stands in for a missing CLAUDE.md', () => {
  const agents = find(withAgents, 'AGENTS.md')
  assert.equal(agents?.status, 'start')
  assert.equal(agents?.note, 'read because no CLAUDE.md is in reach')
  // The missing CLAUDE.md is not a finding while AGENTS.md stands in for it.
  assert.equal(
    read(withAgents).sources.some((one) => one.kind === 'project' && one.status === 'absent'),
    false,
  )
})

test('an AGENTS.md beside a CLAUDE.md is listed as kept out', () => {
  assert.equal(find(withBoth, 'AGENTS.md')?.status, 'skipped')
})

test('a CLAUDE.local.md alone is enough to keep AGENTS.md out', () => {
  assert.equal(find(withLocalOnly, 'AGENTS.md')?.status, 'skipped')
})

const andMode = fixture({
  'AGENTS.md': '# Agents\n',
  'CLAUDE.md': '# Claude\n',
  'settings.json': JSON.stringify({
    pluginConfigs: {
      'cc-plugin-agents-md@builtin': { options: { instructionFiles: 'claude-md-and-agents-md' } },
    },
  }),
})

test('the "Project instructions" setting can read AGENTS.md alongside CLAUDE.md', () => {
  assert.equal(read(andMode).agentsMode, 'claude-md-and-agents-md')
  assert.equal(find(andMode, 'AGENTS.md')?.status, 'start')
})

const managedOnly = fixture({
  'CLAUDE.md': '# Claude\n',
  'settings.json': JSON.stringify({
    pluginConfigs: { 'agents-md@builtin': { options: { instructionFiles: 'managed-only' } } },
  }),
})

test('managed-only keeps every project file out, under the plugin’s old id too', () => {
  assert.equal(find(managedOnly, 'CLAUDE.md')?.status, 'skipped')
})

const parent = fixture({
  'CLAUDE.md': '# Monorepo\n',
  'app/package.json': '{}',
  'app/AGENTS.md': '# Agents\n',
})
const app = path.join(parent, 'app')

test('a CLAUDE.md in a folder above is listed, and keeps AGENTS.md out', () => {
  const above = read(app).sources.find((source) => source.path === path.join(parent, 'CLAUDE.md'))
  assert.equal(above?.kind, 'ancestor')
  assert.equal(above?.status, 'start')
  assert.equal(find(app, 'AGENTS.md')?.status, 'skipped')
})

const rules = fixture({
  'CLAUDE.md': '# Claude\n',
  '.claude/rules/style.md': '# Always\n',
  '.claude/rules/api/routes.md':
    '---\npaths:\n  - "src/api/**/*.ts"\n  - src/routes/*.ts\n---\n# API\n',
  'rules/mine.md': '# Mine\n',
})

test('rules load at start, or on demand when they name paths', () => {
  const always = find(rules, '.claude/rules/style.md')
  assert.equal(always?.kind, 'rule')
  assert.equal(always?.status, 'start')
  const scoped = find(rules, '.claude/rules/api/routes.md')
  assert.equal(scoped?.status, 'on-demand')
  assert.deepEqual(scoped?.patterns, ['src/api/**/*.ts', 'src/routes/*.ts'])
  // `<home>/rules` is the user's: here home is the fixture itself.
  assert.equal(find(rules, 'rules/mine.md')?.kind, 'user-rule')
})

test('rule paths read as a list, an inline list or a string', () => {
  assert.deepEqual(rulePaths('---\npaths: [a/*.ts, "b/**"]\n---\n'), ['a/*.ts', 'b/**'])
  assert.deepEqual(rulePaths('---\npaths: a/*.ts, b/*.ts\n---\n'), ['a/*.ts', 'b/*.ts'])
  assert.equal(rulePaths('# no frontmatter\n'), null)
})

const excluded = fixture({
  'CLAUDE.md': '# Claude\n',
  'packages/legacy/CLAUDE.md': '# Old\n',
  '.claude/settings.json': JSON.stringify({ claudeMdExcludes: ['**/legacy/CLAUDE.md'] }),
})

test('claudeMdExcludes keeps a matching file out', () => {
  assert.equal(find(excluded, 'packages/legacy/CLAUDE.md')?.status, 'skipped')
  assert.equal(find(excluded, 'CLAUDE.md')?.status, 'start')
})

test('globs: ** crosses folders, * stays in one', () => {
  assert.ok(globToRegExp('/repo/**/CLAUDE.md').test('/repo/a/b/CLAUDE.md'))
  assert.ok(globToRegExp('/repo/**/CLAUDE.md').test('/repo/CLAUDE.md'))
  assert.ok(!globToRegExp('/repo/*/CLAUDE.md').test('/repo/a/b/CLAUDE.md'))
})

const imports = fixture({
  'CLAUDE.md':
    'See @docs/one.md for more.\n\n```\n@docs/fenced.md\n```\n\nPing `@docs/span.md` or @someone.\n',
  'docs/one.md': '@two.md\n',
  'docs/two.md': '@three.md\n',
  'docs/three.md': '@four.md\n',
  'docs/four.md': '@five.md\n',
  'docs/five.md': '# too deep\n',
  'docs/fenced.md': '# fenced\n',
  'docs/span.md': '# span\n',
})

test('@imports are followed inside sentences and up to four hops, never in code', () => {
  const sources = read(imports).sources.filter((source) => source.kind === 'import')
  const names = sources.map((source) => path.basename(source.path)).sort()
  assert.deepEqual(names, ['four.md', 'one.md', 'three.md', 'two.md'])
})

const managedKey = fixture({
  'CLAUDE.md': '# Claude\n',
  'remote-settings.json': JSON.stringify({ claudeMd: 'Always answer in French.' }),
})

test('a claudeMd key in pushed settings is listed with its text', () => {
  const key = read(managedKey).sources.find((source) => source.path.endsWith('#claudeMd'))
  assert.equal(key?.kind, 'managed')
  assert.equal(key?.content, 'Always answer in French.')
})

const nested = fixture({
  'CLAUDE.md': '# Claude\n',
  'pkg/CLAUDE.local.md': '# Mine\n',
  'other/AGENTS.md': '# Agents\n',
})

test('subfolders bring their CLAUDE.local.md and AGENTS.md on demand', () => {
  assert.equal(find(nested, 'pkg/CLAUDE.local.md')?.status, 'on-demand')
  // AGENTS.md stays out while a CLAUDE.md is in reach, in a subfolder as at the top.
  assert.equal(find(nested, 'other/AGENTS.md')?.status, 'skipped')
})
