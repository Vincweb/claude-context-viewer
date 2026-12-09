import assert from 'node:assert/strict'
import path from 'node:path'
import { test } from 'node:test'
import { discoverCoworkHomes } from './homes'
import { fixture } from './testing'

const data = fixture({
  'local-agent-mode-sessions/acct/org/local_abc/.claude/projects/-sessions-x/one.jsonl': '{}\n',
  'local-agent-mode-sessions/acct/org/agent/local_ditto_org/.claude/projects/session/two.jsonl':
    '{}\n',
  'local-agent-mode-sessions/acct/org/local_empty/.claude/settings.json': '{}',
  'local-agent-mode-sessions/acct/org/cowork_plugins/README.md': '# not a home',
})

test('each Cowork session’s own Claude Code folder is found, the agent’s too', () => {
  const found = discoverCoworkHomes([data])
    .map((dir) => path.relative(data, dir))
    .sort()
  assert.deepEqual(found, [
    path.join('local-agent-mode-sessions/acct/org/agent/local_ditto_org/.claude'),
    path.join('local-agent-mode-sessions/acct/org/local_abc/.claude'),
  ])
})
