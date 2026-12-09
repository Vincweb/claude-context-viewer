import assert from 'node:assert/strict'
import path from 'path'
import { test } from 'node:test'
import { readInventory } from './inventory'
import { fixture } from './testing'

const root = fixture({
  'home/projects/.keep': '',
  'home/skills/one/SKILL.md':
    '---\nname: one\ndescription: >\n  folded over\n  two lines\n---\nbody',
  'home/agent-memory/reviewer/MEMORY.md': '',
  'repo/.claude/agents/helper.md': '---\nname: helper\ndescription: "Helps."\n---\n',
  'repo/.claude/output-styles/terse.md': '---\nname: terse\ndescription: Short.\n---\n',
  'plugin/skills/two/SKILL.md': '---\nname: two\ndescription: From a plugin.\n---\n',
  'home/plugins/installed_plugins.json': '',
})

test('skills, agents, styles, plugins and agent memory are all listed', async () => {
  const fs = await import('fs')
  fs.writeFileSync(
    path.join(root, 'home/plugins/installed_plugins.json'),
    JSON.stringify({
      plugins: {
        'two@market': [{ scope: 'user', installPath: path.join(root, 'plugin') }],
        'other@market': [{ scope: 'project', projectPath: '/elsewhere', installPath: '/x' }],
      },
    }),
  )
  const { items } = readInventory(path.join(root, 'home'), path.join(root, 'repo'))
  const seen = items.map((item) => `${item.kind}:${item.scope}:${item.name}`).sort()
  assert.deepEqual(seen, [
    'agent-memory:user:reviewer',
    'agent:project:helper',
    'skill:plugin:two',
    'skill:user:one',
    'style:project:terse',
  ])
  assert.equal(items.find((item) => item.name === 'one')?.description, 'folded over two lines')
  assert.equal(items.find((item) => item.name === 'two')?.plugin, 'two@market')
})
