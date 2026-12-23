import assert from 'node:assert/strict'
import { test } from 'node:test'
import { HoldsReader } from './holds'

const user = (content: unknown, uuid = 'u') => ({ type: 'user', uuid, message: { content } })
const assistant = (content: unknown[], uuid = 'a') => ({
  type: 'assistant',
  uuid,
  message: { content },
})

const call = (id: string, name: string, input: Record<string, unknown>) => ({
  type: 'tool_use',
  id,
  name,
  input,
})
const result = (id: string, content: unknown) => ({ type: 'tool_result', tool_use_id: id, content })

const part = (holds: ReturnType<HoldsReader['holds']>, kind: string) =>
  holds.parts.find((one) => one.kind === kind)

test('a conversation is weighed part by part, beside the stack the layers weighed', () => {
  const reader = new HoldsReader()
  reader.feed(user('fix the export'))
  reader.feed(assistant([{ type: 'text', text: 'Looking.' }]))
  reader.feed(assistant([call('t1', 'Read', { file_path: '/app/export.ts' })]))
  reader.feed(user([result('t1', 'x'.repeat(400))]))
  reader.feed(assistant([call('t2', 'Bash', { command: 'pnpm test\necho done' })]))
  reader.feed(user([result('t2', [{ type: 'text', text: 'y'.repeat(100) }, { type: 'image' }])]))

  const holds = reader.holds(8000, 0)
  assert.deepEqual(part(holds, 'stack'), { kind: 'stack', chars: 8000, count: 1 })
  assert.equal(part(holds, 'summary'), undefined)
  assert.deepEqual(part(holds, 'prompts'), { kind: 'prompts', chars: 14, count: 1 })
  assert.deepEqual(part(holds, 'replies'), { kind: 'replies', chars: 8, count: 1 })
  assert.equal(part(holds, 'calls')?.count, 2)
  assert.deepEqual(part(holds, 'results'), { kind: 'results', chars: 500, count: 2 })
  assert.equal(holds.images, 1)
  assert.deepEqual(holds.tools, [
    { name: 'Read', count: 1, chars: 400 },
    { name: 'Bash', count: 1, chars: 100 },
  ])
  // Each heavy result says what was asked: the file read, the first line of the command.
  assert.deepEqual(
    holds.heaviest.map((one) => [one.name, one.detail, one.chars]),
    [
      ['Read', '/app/export.ts', 400],
      ['Bash', 'pnpm test', 100],
    ],
  )
})

test('thinking kept as a signature is counted, since it cannot be weighed', () => {
  const reader = new HoldsReader()
  reader.feed(assistant([{ type: 'thinking', thinking: '', signature: 'abc' }]))
  reader.feed(assistant([{ type: 'thinking', thinking: 'a plan', signature: 'abc' }]))
  const holds = reader.holds(0, 0)
  assert.equal(holds.sealed, 1)
  assert.deepEqual(part(holds, 'replies'), { kind: 'replies', chars: 6, count: 1 })
})

test('a compaction empties the conversation but for the records it kept', () => {
  const reader = new HoldsReader()
  reader.feed(user('an old prompt', 'u1'))
  reader.feed(assistant([call('t1', 'Read', { file_path: 'a.ts' })], 'a1'))
  reader.feed(user([result('t1', 'x'.repeat(900))], 'u2'))
  reader.feed(user('the last thing said', 'u3'))
  reader.compact(new Set(['u3']))
  // The summary is injected as a user message; the layers weigh it, so it is not a prompt here.
  reader.feed({ ...user('Summary of the conversation so far…', 'u4'), isCompactSummary: true })
  reader.feed(user('carry on', 'u5'))

  const holds = reader.holds(4000, 1200)
  assert.deepEqual(part(holds, 'summary'), { kind: 'summary', chars: 1200, count: 1 })
  assert.deepEqual(part(holds, 'prompts'), { kind: 'prompts', chars: 27, count: 2 })
  assert.equal(part(holds, 'results'), undefined)
  assert.deepEqual(holds.heaviest, [])
})

test("a sub-agent's turns are in its own window, not this one", () => {
  const reader = new HoldsReader()
  reader.feed({ ...user('explore the repo'), isSidechain: true })
  assert.deepEqual(reader.holds(0, 0).parts, [])
})
