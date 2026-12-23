import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import { context, sessions } from './sessions'
import { fixture, record } from './server/testing'

/** What a command wrote to stdout, with colour off as in a pipe. */
const printed = (run: () => number) => {
  const lines: string[] = []
  const write = process.stdout.write.bind(process.stdout)
  process.stdout.write = (chunk: string | Uint8Array) => {
    lines.push(String(chunk))
    return true
  }
  try {
    return { code: run(), text: lines.join('') }
  } finally {
    process.stdout.write = write
  }
}

const reply = (id: string, sent: number, at: string) => ({
  type: 'assistant',
  timestamp: at,
  uuid: `u-${id}`,
  message: {
    id,
    model: 'claude-test-1',
    role: 'assistant',
    content: [{ type: 'text', text: 'done' }],
    usage: { input_tokens: 10, cache_read_input_tokens: sent - 10, output_tokens: 5 },
  },
})

const slug = '-tmp-app'
const home = fixture({
  [`projects/${slug}/aaaaaaaa-1111.jsonl`]: [
    {
      type: 'user',
      timestamp: '2026-01-01T10:00:00.000Z',
      cwd: '/tmp/app',
      message: { role: 'user', content: 'tidy the changelog' },
    },
    reply('m1', 20000, '2026-01-01T10:00:05.000Z'),
    reply('m2', 48000, '2026-01-01T10:01:00.000Z'),
    {
      type: 'system',
      subtype: 'compact_boundary',
      timestamp: '2026-01-01T10:02:00.000Z',
      compactMetadata: { trigger: 'auto', preTokens: 48000 },
    },
    reply('m3', 30000, '2026-01-01T10:03:00.000Z'),
  ]
    .map(record)
    .join(''),
})

const forced = process.env.FORCE_COLOR
beforeEach(() => {
  process.env.FORCE_COLOR = '0'
})
afterEach(() => {
  if (forced === undefined) delete process.env.FORCE_COLOR
  else process.env.FORCE_COLOR = forced
})

const options = (args: string[], json = false) => ({
  home,
  args,
  json,
  flags: new Set<string>(),
  project: slug,
})

test('sessions lists each one with the window the API measured', () => {
  const { code, text } = printed(() => sessions(options([])))
  assert.equal(code, 0)
  assert.match(text, /ID\s+LAST ACTIVE\s+WINDOW\s+PEAK\s+COMPACTED\s+TITLE/)
  assert.match(text, /aaaaaaaa\s+\S+ \S+\s+[█░]{8} 30\.0k\s+48\.0k\s+×1\s+tidy the changelog/)
})

test('sessions --json carries the same figures, and no drawing', () => {
  const { text } = printed(() => sessions(options([], true)))
  const report = JSON.parse(text) as { sessions: { window: { now: number; peak: number } }[] }
  assert.deepEqual(
    report.sessions.map((session) => [session.window.now, session.window.peak]),
    [[30000, 48000]],
  )
  assert.doesNotMatch(text, /[█░]/)
})

test('context leads with the measured window, then what it holds, then the layers', () => {
  const { code, text } = printed(() => context(options(['aaaa'])))
  assert.equal(code, 0)
  assert.match(text, /30\.0k tokens at the last request, 99 % read from cache/)
  assert.match(text, /peak 48\.0k · first request 20\.0k · 3 requests · 1 compaction\b/)
  const order = ['Window, measured', 'What it holds now', 'The injected stack, layer by layer']
  assert.deepEqual(
    [...order].sort((a, b) => text.indexOf(a) - text.indexOf(b)),
    order,
  )
})

test('a session that does not exist is said so, with exit code 2', () => {
  const write = process.stderr.write.bind(process.stderr)
  process.stderr.write = () => true
  try {
    assert.equal(context(options(['zzzz'])), 2)
  } finally {
    process.stderr.write = write
  }
})
