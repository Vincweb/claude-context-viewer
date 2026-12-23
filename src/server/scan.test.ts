import assert from 'node:assert/strict'
import fs from 'fs'
import path from 'path'
import { test } from 'node:test'
import { readProjectMemory, readSession, readSessions, scanProjects } from './scan'
import { fixture, record } from './testing'

const CHECKOUT = '-Users-me-app'
const WORKTREE = '-Users-me-app--claude-worktrees-feature'
const OLD = '00000000-0000-4000-8000-000000000001'
const NEW = '00000000-0000-4000-8000-000000000002'
const TREE = '00000000-0000-4000-8000-000000000003'

/** The `instructions` attachment that names the memory index a session was given. */
const autoMem = (index: string) =>
  record({
    type: 'attachment',
    attachment: { type: 'instructions', files: [{ type: 'AutoMem', path: index, content: '' }] },
  })

const prompt = (text: string, timestamp: string, cwd: string) =>
  record({
    type: 'user',
    cwd,
    gitBranch: 'main',
    version: '2.1.0',
    timestamp,
    message: { role: 'user', content: text },
  })

const home = fixture({
  [`projects/${CHECKOUT}/memory/MEMORY.md`]: '- [One](one.md) — a fact\n',
  [`projects/${CHECKOUT}/memory/one.md`]: '---\nname: one\n---\n',
  [`projects/${CHECKOUT}/${OLD}.jsonl`]: prompt(
    'first',
    '2026-01-01T00:00:00.000Z',
    '/Users/me/app',
  ),
  [`projects/${CHECKOUT}/${NEW}.jsonl`]:
    prompt('hello', '2026-02-01T00:00:00.000Z', '/Users/me/app') +
    record({ type: 'assistant', timestamp: '2026-02-02T00:00:00.000Z' }),
  [`projects/${WORKTREE}/${TREE}.jsonl`]: prompt(
    'in the worktree',
    '2026-03-01T00:00:00.000Z',
    '/Users/me/app/.claude/worktrees/feature',
  ),
})
// The worktree's session names the checkout's memory index, which only exists once the fixture does.
fs.appendFileSync(
  path.join(home, 'projects', WORKTREE, `${TREE}.jsonl`),
  autoMem(path.join(home, 'projects', CHECKOUT, 'memory', 'MEMORY.md')),
)

test('one row per project folder, the most recently active first', () => {
  const [worktree, checkout] = scanProjects(home)
  assert.equal(worktree?.slug, WORKTREE)
  assert.equal(checkout?.slug, CHECKOUT)
  assert.equal(checkout?.label, 'app')
  assert.equal(checkout?.sessions, 2)
  assert.equal(checkout?.memoryFiles, 1)
})

test('last active is the last record written, not the first', () => {
  const checkout = scanProjects(home).find((project) => project.slug === CHECKOUT)
  assert.equal(checkout?.lastActive, '2026-02-02T00:00:00.000Z')
})

test('a worktree is tied to the checkout whose memory its sessions load', () => {
  const worktree = scanProjects(home).find((project) => project.slug === WORKTREE)
  assert.equal(worktree?.isWorktree, true)
  assert.equal(worktree?.parent, CHECKOUT)

  const memory = readProjectMemory(home, WORKTREE)
  assert.equal(memory?.sharedWith, CHECKOUT)
  assert.deepEqual(
    memory?.files.map((file) => file.file),
    ['one.md'],
  )
})

test('sessions are described from their first records, newest first', () => {
  const sessions = readSessions(home, CHECKOUT)
  assert.deepEqual(
    sessions?.map((session) => session.id),
    [NEW, OLD],
  )
  assert.equal(sessions?.[0]?.firstPrompt, 'hello')
  assert.equal(sessions?.[0]?.gitBranch, 'main')
  assert.equal(sessions?.[0]?.cliVersion, '2.1.0')
})

test('an unknown project is null, not an error', () => {
  assert.equal(readSessions(home, 'nope'), null)
  assert.equal(readProjectMemory(home, '../..'), null)
})

const attachment = (value: Record<string, unknown>) =>
  record({ type: 'attachment', attachment: value })

/** The definition a snapshot lists for one tool, as the API receives it. */
const definition = (name: string) => ({
  name,
  description: 'x'.repeat(400),
  input_schema: { type: 'object', properties: { path: { type: 'string' } } },
})

const RECENT = '-Users-me-recent'
const recent = fixture({
  [`projects/${RECENT}/${NEW}.jsonl`]:
    prompt('hello', '2026-10-14T00:00:00.000Z', '/Users/me/recent') +
    attachment({ type: 'prompt_snapshot', systemPrompt: ['You are Claude.'] }) +
    attachment({
      type: 'prompt_snapshot',
      systemPrompt: ['You are Claude.'],
      cliPrefix: 'You are Claude Code.',
      tools: [
        { name: 'Read', description: 'x'.repeat(400), schema: definition('Read') },
        {
          name: 'mcp__docs__guide',
          description: 'x'.repeat(400),
          schema: definition('mcp__docs__guide'),
          server: 'docs',
        },
      ],
    }) +
    attachment({ type: 'deferred_tools_delta', addedNames: ['WebFetch'], removedNames: [] }) +
    attachment({ type: 'deferred_tools_delta', addedNames: ['mcp__late__one'], removedNames: [] }),
})

test('a recent session counts the schemas of the tools it was offered', () => {
  const session = readSession(recent, RECENT, NEW)
  const schemas = ['Read', 'mcp__docs__guide']
    .map((name) => JSON.stringify(definition(name)).length)
    .reduce((total, one) => total + one)
  const names = 'WebFetch'.length + 'mcp__late__one'.length
  const prompt = 'You are Claude Code.'.length + 'You are Claude.'.length
  assert.equal(session?.chars, schemas + names + prompt)
  assert.deepEqual(
    session?.layers.map((layer) => layer.type),
    ['prompt_snapshot', 'mcp_tool_schemas', 'tool_schemas', 'deferred_tools_delta'],
  )
})

const read = (filename: string, content: string, uuid: string) =>
  record({
    type: 'attachment',
    uuid,
    attachment: { type: 'file', filename, content: { file: { content } } },
  })

const boundary = (compactMetadata?: Record<string, unknown>) =>
  record({ type: 'system', subtype: 'compact_boundary', uuid: 'boundary', compactMetadata })

const COMPACTED = '-Users-me-compacted'
const TWICE = '00000000-0000-4000-8000-000000000004'
const compacted = fixture({
  [`projects/${COMPACTED}/${NEW}.jsonl`]:
    prompt('hello', '2026-10-14T00:00:00.000Z', '/Users/me/compacted') +
    read('/a', 'before', 'a') +
    record({
      type: 'attachment',
      uuid: 'kept',
      attachment: { type: 'hook_additional_context', hookName: 'hook', content: ['still here'] },
    }) +
    boundary({
      trigger: 'manual',
      preTokens: 900_000,
      postTokens: 18_000,
      preservedMessages: { uuids: ['kept'], allUuids: ['kept'] },
    }) +
    record({
      type: 'user',
      uuid: 'summary',
      isCompactSummary: true,
      message: { role: 'user', content: 'This session is being continued.' },
    }) +
    read('/b', 'after', 'b'),
  [`projects/${COMPACTED}/${TWICE}.jsonl`]:
    read('/a', 'first', 'a') +
    boundary({ trigger: 'auto' }) +
    read('/b', 'second', 'b') +
    boundary() +
    read('/c', 'third', 'c'),
})

const files = (layers: { type: string; blocks: { key: string }[] }[] | undefined) =>
  layers?.find((layer) => layer.type === 'file')?.blocks.map((block) => block.key)

test('in context now starts at the last compaction, with what it kept', () => {
  const session = readSession(compacted, COMPACTED, NEW)
  assert.deepEqual(files(session?.layers), ['/a', '/b'])
  assert.deepEqual(files(session?.current?.layers), ['/b'])
  assert.deepEqual(
    session?.current?.layers.map((layer) => layer.type),
    ['hook_additional_context', 'compact_summary', 'file'],
  )
  assert.deepEqual(session?.compactions, [
    { at: null, trigger: 'manual', preTokens: 900_000, postTokens: 18_000 },
  ])
})

test('a compaction recorded without its metadata still starts the context over', () => {
  const session = readSession(compacted, COMPACTED, TWICE)
  assert.equal(session?.compactions.length, 2)
  assert.deepEqual(session?.compactions[1], {
    at: null,
    trigger: null,
    preTokens: null,
    postTokens: null,
  })
  assert.deepEqual(files(session?.current?.layers), ['/c'])
  assert.deepEqual(files(session?.layers), ['/a', '/b', '/c'])
})

test('a session never compacted has no separate view of the present', () => {
  const session = readSession(recent, RECENT, NEW)
  assert.equal(session?.current, null)
  assert.deepEqual(session?.compactions, [])
})

test('a worktree is still tied when its memory record comes after a long opening', () => {
  const late = '-Users-me-app--claude-worktrees-late'
  const named = '-Users-me-app--claude-worktrees-named'
  const id = '00000000-0000-4000-8000-000000000009'
  const index = path.join(home, 'projects', CHECKOUT, 'memory', 'MEMORY.md')
  const filler = record({ type: 'user', message: { content: 'x'.repeat(300 * 1024) } })
  const opening = prompt('go', '2026-04-01T00:00:00.000Z', '/Users/me/app/.claude/worktrees/x')
  fs.mkdirSync(path.join(home, 'projects', late), { recursive: true })
  fs.writeFileSync(
    path.join(home, 'projects', late, `${id}.jsonl`),
    opening + filler + autoMem(index),
  )
  // No `AutoMem` at all, only a memory file the session wrote to.
  fs.mkdirSync(path.join(home, 'projects', named), { recursive: true })
  fs.writeFileSync(
    path.join(home, 'projects', named, `${id}.jsonl`),
    opening + record({ type: 'assistant', input: { file_path: `${path.dirname(index)}/a.md` } }),
  )
  try {
    const projects = scanProjects(home)
    assert.equal(projects.find((project) => project.slug === late)?.parent, CHECKOUT)
    assert.equal(projects.find((project) => project.slug === named)?.parent, CHECKOUT)
  } finally {
    fs.rmSync(path.join(home, 'projects', late), { recursive: true })
    fs.rmSync(path.join(home, 'projects', named), { recursive: true })
  }
})

test('a memory names the session that wrote it, found in whichever folder holds it', () => {
  const memoryDir = path.join(home, 'projects', CHECKOUT, 'memory')
  fs.writeFileSync(
    path.join(memoryDir, 'two.md'),
    `---\nname: two\nmetadata:\n  type: user\n  originSessionId: ${TREE}\n---\nbody\n`,
  )
  fs.writeFileSync(
    path.join(memoryDir, 'three.md'),
    '---\nname: three\nmetadata:\n  type: user\n  originSessionId: 00000000-dead-4000-8000-000000000000\n---\n',
  )
  try {
    const files = readProjectMemory(home, CHECKOUT)?.files ?? []
    const two = files.find((file) => file.file === 'two.md')
    assert.equal(two?.origin?.slug, WORKTREE)
    assert.equal(two?.origin?.isWorktree, true)
    const three = files.find((file) => file.file === 'three.md')
    assert.equal(three?.origin?.slug, null)
  } finally {
    fs.rmSync(path.join(memoryDir, 'two.md'))
    fs.rmSync(path.join(memoryDir, 'three.md'))
  }
})

test('the request shapes a session sent are read back, with the last one in full', () => {
  const id = '00000000-0000-4000-8000-00000000000a'
  const file = path.join(home, 'projects', CHECKOUT, `${id}.jsonl`)
  const request = (hash: string, model: string) =>
    record({
      type: 'api-request',
      shapeHash: hash,
      timestamp: '2026-02-03T00:00:00.000Z',
      params: { model, max_tokens: 1000, output_config: { effort: 'high' } },
    })
  fs.writeFileSync(
    file,
    prompt('go', '2026-02-03T00:00:00.000Z', '/Users/me/app') +
      request('h1', 'm-1') +
      record({
        type: 'api-request-shape',
        shapeHash: 'h1',
        shape: { system: [{ type: 'text', text: 'one' }], tools: [{ name: 'Read' }] },
      }) +
      record({
        type: 'api-request-shape',
        shapeHash: 'h2',
        shape: {
          system: [
            { type: 'text', text: 'two' },
            { type: 'text', text: 'three' },
          ],
          tools: [],
        },
      }) +
      request('h2', 'm-2') +
      request('h2', 'm-2'),
  )
  try {
    const api = readSession(home, CHECKOUT, id)?.api
    assert.equal(api?.requests, 3)
    assert.deepEqual(
      api?.shapes.map((shape) => [shape.hash, shape.requests, shape.tools]),
      [
        ['h1', 1, 1],
        ['h2', 2, 0],
      ],
    )
    assert.deepEqual(
      api?.latest?.system.map((block) => block.text),
      ['two', 'three'],
    )
    assert.equal(api?.last?.model, 'm-2')
    assert.equal(api?.last?.effort, 'high')
  } finally {
    fs.rmSync(file)
  }
})

test('a session is called by the title at the end of its transcript, past any envelope', () => {
  const id = '00000000-0000-4000-8000-00000000000b'
  const file = path.join(home, 'projects', CHECKOUT, `${id}.jsonl`)
  const at = '2026-02-04T00:00:00.000Z'
  // Long enough that the title sits outside the head a listing reads first.
  const filler = record({ type: 'assistant', timestamp: at, pad: 'x'.repeat(2000) }).repeat(200)
  const opening =
    prompt('<system-reminder>\nYou are in a worktree.\n</system-reminder>', at, '/Users/me/app') +
    prompt(
      '<relay from="coordinator" reason="spawn"><note>Rework the import screen.</note></relay>',
      at,
      '/Users/me/app',
    )
  fs.writeFileSync(file, opening + filler)
  try {
    const before = readSessions(home, CHECKOUT)?.find((session) => session.id === id)
    assert.equal(before?.title, null)
    assert.equal(before?.firstPrompt, 'Rework the import screen.')

    fs.appendFileSync(
      file,
      record({ type: 'ai-title', aiTitle: 'Import screen', sessionId: id }) +
        record({ type: 'custom-title', customTitle: 'Rework the import screen' }) +
        record({ type: 'assistant', timestamp: at }),
    )
    const after = readSessions(home, CHECKOUT)?.find((session) => session.id === id)
    assert.equal(after?.title, 'Rework the import screen')
    assert.equal(readSession(home, CHECKOUT, id)?.session.title, 'Rework the import screen')
  } finally {
    fs.rmSync(file)
  }
})

test('a session carries its window as the API measured it, and what started it', () => {
  const id = '00000000-0000-4000-8000-00000000000c'
  const dir = path.join(home, 'projects', CHECKOUT)
  const file = path.join(dir, `${id}.jsonl`)
  const at = '2026-02-05T00:00:00.000Z'
  const reply = (message: string, input: number, content: unknown[]) =>
    record({
      type: 'assistant',
      timestamp: at,
      message: {
        id: message,
        model: 'model-a',
        content,
        usage: { input_tokens: input, cache_read_input_tokens: 1000, output_tokens: 10 },
      },
    })
  fs.writeFileSync(
    file,
    record({
      type: 'user',
      cwd: '/Users/me/app',
      entrypoint: 'cli',
      timestamp: at,
      message: {
        role: 'user',
        content: '<scheduled-task name="weekly-report" file="/x/SKILL.md">\nRun the report.',
      },
    }) +
      reply('m1', 200, [
        { type: 'tool_use', id: 't1', name: 'Read', input: { file_path: 'a.ts' } },
      ]) +
      record({
        type: 'user',
        timestamp: at,
        message: { content: [{ type: 'tool_result', tool_use_id: 't1', content: 'x'.repeat(80) }] },
      }) +
      reply('m2', 500, [{ type: 'text', text: 'Done.' }]),
  )
  fs.mkdirSync(path.join(dir, id, 'subagents'), { recursive: true })
  fs.writeFileSync(path.join(dir, id, 'subagents', 'agent-a1.jsonl'), '')
  fs.writeFileSync(path.join(dir, id, 'subagents', 'agent-a1.meta.json'), '{}')
  try {
    const listed = readSessions(home, CHECKOUT, true)?.find((session) => session.id === id)
    assert.equal(listed?.origin, 'scheduled')
    assert.equal(listed?.firstPrompt, 'weekly-report')
    assert.equal(listed?.entrypoint, 'cli')
    assert.equal(listed?.subagents, 1)
    assert.deepEqual(listed?.window, {
      requests: 2,
      now: 1500,
      peak: 1500,
      start: 1200,
      compactions: 0,
      model: 'model-a',
    })
    // A list that did not ask for the measure does not pay for it.
    assert.equal(readSessions(home, CHECKOUT)?.find((session) => session.id === id)?.window, null)
    // The newest session of the project: its first request is what the list of projects shows.
    assert.equal(scanProjects(home).find((project) => project.slug === CHECKOUT)?.start, 1200)

    const session = readSession(home, CHECKOUT, id)
    assert.deepEqual(session?.session.window, listed?.window)
    assert.equal(session?.window?.output, 20)
    assert.deepEqual(session?.holds.tools, [{ name: 'Read', count: 1, chars: 80 }])
  } finally {
    fs.rmSync(file)
    fs.rmSync(path.join(dir, id), { recursive: true })
  }
})
