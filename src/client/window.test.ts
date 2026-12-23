import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Layer, LayerBlock, SessionSummary, WindowHolds } from '../shared/types'
import {
  axisFor,
  diffLayers,
  groupBlocks,
  nearest,
  plot,
  previousSession,
  searchLayers,
  serverNames,
  toolName,
  unweighed,
} from './window'

const block = (title: string, text: string, group?: string): LayerBlock => ({
  title,
  key: title,
  text,
  chars: text.length,
  ...(group ? { group } : {}),
})

const layer = (type: string, blocks: LayerBlock[], group: Layer['group'] = 'system'): Layer => {
  const chars = blocks.reduce((sum, one) => sum + one.chars, 0)
  return { type, label: type, group, chars, tokens: Math.round(chars / 4), occurrences: 1, blocks }
}

test('an axis tops out on a round number, in a handful of steps', () => {
  assert.deepEqual(axisFor(366_355), { top: 400_000, step: 100_000 })
  assert.deepEqual(axisFor(143_000), { top: 150_000, step: 50_000 })
  assert.deepEqual(axisFor(9_400), { top: 10_000, step: 2_500 })
  assert.deepEqual(axisFor(0), { top: 1, step: 1 })
})

test('requests are spread evenly across the frame, the heaviest near the top', () => {
  const frame = { width: 500, height: 200, left: 50, right: 50, top: 0 }
  const points = [
    { n: 1, at: null, tokens: 0 },
    { n: 2, at: null, tokens: 200_000 },
    { n: 3, at: null, tokens: 100_000 },
  ]
  const { x, y, line, ticks, top } = plot(points, frame)
  assert.deepEqual([x(1), x(2), x(3)], [50, 250, 450])
  assert.deepEqual([y(0), y(200_000), y(100_000)], [200, 0, 100])
  assert.equal(line, 'M50.0,200.0L250.0,0.0L450.0,100.0')
  assert.deepEqual(ticks, [0, 50_000, 100_000, 150_000, 200_000])
  assert.equal(top, 200_000)
  assert.equal(nearest(points, 260, x), 1)
  assert.equal(nearest(points, 10, x), 0)
  // One request has nowhere to spread to: it sits in the middle.
  assert.equal(plot(points.slice(0, 1), frame).x(1), 250)
})

test('what cannot be weighed is what the measure holds beyond the parts, never less than none', () => {
  const holds: WindowHolds = {
    parts: [
      { kind: 'stack', chars: 400_000, count: 1 },
      { kind: 'results', chars: 80_000, count: 9 },
    ],
    images: 0,
    sealed: 3,
    tools: [],
    heaviest: [],
  }
  assert.equal(unweighed(200_000, holds), 80_000)
  assert.equal(unweighed(100_000, holds), 0)
})

test('an MCP tool is named apart from its server', () => {
  assert.deepEqual(toolName('mcp__hearthbot__post_message'), {
    tool: 'post_message',
    server: 'hearthbot',
  })
  assert.deepEqual(toolName('Bash'), { tool: 'Bash', server: null })
})

test('blocks are weighed with their group, the heaviest group first', () => {
  const groups = groupBlocks([
    block('a', 'x'.repeat(10), 'small'),
    block('b', 'x'.repeat(50), 'large'),
    block('c', 'x'.repeat(5), 'small'),
  ])
  assert.deepEqual(
    groups.map((group) => [group.name, group.chars, group.blocks.length]),
    [
      ['large', 50, 1],
      ['small', 15, 2],
    ],
  )
})

test('a search finds every block holding the words, with what surrounds the first', () => {
  const layers = [
    layer('prompt_snapshot', [
      block('System', 'Be concise.\nNever push a tag. Tag means release.'),
    ]),
    layer('skill_listing', [block('release-tag', 'Cuts a release.'), block('other', 'Nothing.')]),
  ]
  const found = searchLayers(layers, 'TAG')
  assert.deepEqual(
    found.map((one) => [one.layer.type, one.block.title, one.hits]),
    [
      ['prompt_snapshot', 'System', 2],
      // Matched on its title alone: nothing to count in its text.
      ['skill_listing', 'release-tag', 0],
    ],
  )
  assert.deepEqual(found[0]?.excerpt, {
    before: 'Be concise. Never push a ',
    match: 'tag',
    after: '. Tag means release.',
  })
  assert.deepEqual(searchLayers(layers, 'a'), [])
})

test('two stacks differ by the blocks that came, went or changed size', () => {
  const before = [
    layer('prompt_snapshot', [block('System', 'same')]),
    layer('skill_listing', [block('review', 'short'), block('deploy', 'gone')], 'capabilities'),
    layer('file', [block('a.ts', 'read before')], 'runtime'),
  ]
  const after = [
    layer('prompt_snapshot', [block('System', 'same')]),
    layer('skill_listing', [block('review', 'much longer'), block('audit', 'new')], 'capabilities'),
    layer('mcp_tool_schemas', [block('mcp__x__y', 'a whole schema')], 'capabilities'),
    layer('file', [block('b.ts', 'read after')], 'runtime'),
  ]
  assert.deepEqual(diffLayers(before, after), [
    {
      type: 'mcp_tool_schemas',
      label: 'mcp_tool_schemas',
      before: 0,
      after: 14,
      added: ['mcp__x__y'],
      removed: [],
      resized: [],
    },
    {
      type: 'skill_listing',
      label: 'skill_listing',
      before: 9,
      after: 14,
      added: ['audit'],
      removed: ['deploy'],
      resized: ['review'],
    },
  ])
  assert.deepEqual(diffLayers(before, before), [])
})

test('the previous session is the one that started last before, whichever was touched last', () => {
  const session = (id: string, startedAt: string | null): SessionSummary => ({
    id,
    startedAt,
    lastActive: null,
    bytes: 0,
    gitBranch: null,
    cliVersion: null,
    firstPrompt: null,
    title: null,
    origin: null,
    entrypoint: null,
    subagents: 0,
    window: null,
  })
  // Listed by last activity, as the server sends them: not the order they started in.
  const sessions = [
    session('c', '2026-01-03T00:00:00.000Z'),
    session('a', '2026-01-01T00:00:00.000Z'),
    session('d', null),
    session('b', '2026-01-02T00:00:00.000Z'),
  ]
  assert.equal(previousSession(sessions, 'c')?.id, 'b')
  assert.equal(previousSession(sessions, 'b')?.id, 'a')
  assert.equal(previousSession(sessions, 'a'), null)
  assert.equal(previousSession(sessions, 'd'), null)
  assert.equal(previousSession(sessions, 'missing'), null)
})

test('a server is named by the schema layer that carries its name beside its id', () => {
  const tool = (title: string, group?: string): LayerBlock => ({
    title,
    chars: 10,
    text: '',
    key: title,
    ...(group ? { group } : {}),
  })
  const layers = [
    { blocks: [tool('mcp__0a1b2c3d__update', 'Docs'), tool('mcp__plain__read'), tool('Bash')] },
  ] as Layer[]
  assert.deepEqual([...serverNames(layers)], [['0a1b2c3d', 'Docs']])
})
