import assert from 'node:assert/strict'
import fs from 'fs'
import path from 'path'
import { test } from 'node:test'
import { fixture, record } from './testing'
import { readWindowStart, readWindowSummary, WindowReader } from './window'

type Usage = { input?: number; written?: number; read?: number; output?: number }

const usage = ({ input = 0, written = 0, read = 0, output = 0 }: Usage) => ({
  input_tokens: input,
  cache_creation_input_tokens: written,
  cache_read_input_tokens: read,
  output_tokens: output,
})

const reply = (id: string, sent: Usage, more: Record<string, unknown> = {}) => ({
  type: 'assistant',
  timestamp: '2026-01-01T00:00:00.000Z',
  message: { id, model: 'model-a', usage: usage(sent) },
  ...more,
})

const boundary = {
  type: 'system',
  subtype: 'compact_boundary',
  compactMetadata: { trigger: 'auto' },
}

const read = (records: Record<string, unknown>[]) => {
  const reader = new WindowReader()
  for (const one of records) reader.feed(one)
  return reader.window()
}

test('a request is everything it was sent: fresh input and both sides of the cache', () => {
  const window = read([
    reply('m1', { input: 10, written: 1000, read: 0 }),
    reply('m2', { input: 5, written: 200, read: 1000 }),
  ])
  assert.deepEqual(
    window?.points.map((point) => [point.n, point.tokens]),
    [
      [1, 1010],
      [2, 1205],
    ],
  )
  assert.equal(window?.start, 1010)
  assert.equal(window?.now, 1205)
  assert.equal(window?.cached, 1000)
  assert.equal(window?.peak, 1205)
  assert.equal(window?.model, 'model-a')
})

test('a reply recorded once per block is one request, with the output it ended on', () => {
  const window = read([
    reply('m1', { input: 100, output: 1 }),
    reply('m1', { input: 100, output: 1 }),
    reply('m1', { input: 100, output: 40 }),
  ])
  assert.equal(window?.requests, 1)
  assert.equal(window?.output, 40)
})

test("a sub-agent's requests and the client's own replies are not the session's window", () => {
  const window = read([
    reply('m1', { input: 100 }),
    reply('m2', { input: 9000 }, { isSidechain: true }),
    // Written by the client on an interruption: no model was sent anything.
    reply('m3', {}, { message: { id: 'm3', model: '<synthetic>', usage: usage({}) } }),
  ])
  assert.equal(window?.requests, 1)
  assert.equal(window?.peak, 100)
  assert.deepEqual(window?.models, ['model-a'])
})

test('a request that consulted an advisor counts its last own iteration, not their sum', () => {
  const window = read([
    {
      type: 'assistant',
      message: {
        id: 'm1',
        model: 'model-a',
        usage: {
          ...usage({ input: 30, read: 5000 }),
          iterations: [
            { type: 'message', ...usage({ input: 10, read: 2000 }) },
            { type: 'advisor_message', ...usage({ input: 99999 }) },
            { type: 'message', ...usage({ input: 20, read: 3000 }) },
          ],
        },
      },
    },
  ])
  assert.equal(window?.now, 3020)
})

test('a compaction is placed by the requests either side of it', () => {
  const window = read([
    reply('m1', { input: 100 }),
    reply('m2', { input: 900 }),
    boundary,
    reply(
      'm3',
      { input: 300 },
      { message: { id: 'm3', model: 'model-b', usage: usage({ input: 300 }) } },
    ),
    boundary,
  ])
  assert.deepEqual(window?.drops, [
    { at: null, trigger: 'auto', before: 900, after: 300, n: 3 },
    // The session stopped on this one: nothing was sent after it yet.
    { at: null, trigger: 'auto', before: 300, after: null, n: null },
  ])
  assert.equal(window?.compactions, 2)
  assert.equal(window?.peak, 900)
  assert.equal(window?.now, 300)
  assert.deepEqual(window?.models, ['model-a', 'model-b'])
})

test('a session nobody answered has no window', () => {
  assert.equal(read([{ type: 'user', message: { content: 'hello' } }]), null)
})

test('a long session is thinned to its peaks, keeping every drop and where it stands now', () => {
  const records: Record<string, unknown>[] = []
  for (let index = 1; index <= 3000; index += 1) {
    if (index === 1501) records.push(boundary)
    // Climbs to 1500, drops to 1, climbs again.
    records.push(reply(`m${index}`, { input: index <= 1500 ? index : index - 1500 }))
  }
  const window = read(records)
  assert.equal(window?.requests, 3000)
  assert.ok((window?.points.length ?? 0) <= 700)
  assert.ok(window?.points.some((point) => point.tokens === 1500))
  // The first request after the compaction is the low point a stretch's highest would hide.
  assert.ok(window?.points.some((point) => point.n === 1501 && point.tokens === 1))
  assert.equal(window?.points.at(-1)?.n, 3000)
})

const home = fixture({})

test('a transcript is read for its usage alone, and only what was appended the next time', () => {
  const file = path.join(home, 'session.jsonl')
  const noise = record({ type: 'user', message: { content: 'x'.repeat(5000) } })
  // A tool result that quotes a transcript: the words are there, escaped, and it is not a reply.
  const quoted = record({ type: 'user', message: { content: '{"usage":{"input_tokens":7}}' } })
  fs.writeFileSync(file, noise + record(reply('m1', { input: 100 })) + quoted + noise)
  assert.deepEqual(readWindowSummary(file), {
    requests: 1,
    now: 100,
    peak: 100,
    start: 100,
    compactions: 0,
    model: 'model-a',
  })

  // A line still being written is left alone until it is whole.
  const next = record(reply('m2', { input: 400 }))
  fs.appendFileSync(file, record(boundary) + next.slice(0, 40))
  assert.equal(readWindowSummary(file)?.requests, 1)
  assert.equal(readWindowSummary(file)?.compactions, 1)
  fs.appendFileSync(file, next.slice(40))
  const grown = readWindowSummary(file)
  assert.equal(grown?.requests, 2)
  assert.equal(grown?.now, 400)
  assert.equal(grown?.start, 100)

  // Rewritten shorter: read again from the start rather than resumed.
  fs.writeFileSync(file, record(reply('m9', { input: 5 })))
  assert.equal(readWindowSummary(file)?.now, 5)
  assert.equal(readWindowSummary(path.join(home, 'missing.jsonl')), null)
})

test('the first request is read from the head of a transcript, once it has been answered', () => {
  const file = path.join(home, 'start.jsonl')
  const prompt = record({ type: 'user', message: { content: 'hello' } })
  fs.writeFileSync(file, prompt)
  // Nobody has answered yet: nothing measured, and nothing remembered against the file.
  assert.equal(readWindowStart(file), null)
  assert.equal(readWindowStart(file), null)

  fs.appendFileSync(file, record(reply('m1', { input: 12, written: 30_000 })))
  assert.equal(readWindowStart(file), 30_012)
  // Whatever comes after, the session started where it started.
  fs.appendFileSync(file, record(reply('m2', { input: 9, read: 30_000, written: 4000 })))
  assert.equal(readWindowStart(file), 30_012)
  assert.equal(readWindowStart(path.join(home, 'missing.jsonl')), null)
})
