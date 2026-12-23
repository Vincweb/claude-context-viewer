import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cleanPrompt, isTitleRecord, recordedTitle } from './titles'

test('a plain prompt is kept, trimmed and without blank lines', () => {
  assert.deepEqual(cleanPrompt('  fix the export button\n\n  on Safari \n'), {
    text: 'fix the export button\non Safari',
    origin: null,
  })
})

test("a coordinator's relay gives its note, and says where it came from", () => {
  const raw = [
    '<relay from="coordinator" session="session_01" reason="spawn">',
    '  The note below was written by the coordinator.',
    '  <note>',
    '      Rework the import screen.',
    '      Keep the old route.',
    '  </note>',
    '  The server wrote the rest of this relay.',
    '</relay>',
  ].join('\n')
  assert.deepEqual(cleanPrompt(raw), {
    text: 'Rework the import screen.\nKeep the old route.',
    origin: 'coordinator',
  })
})

test('a relay cut before its note closes still gives what it holds of it', () => {
  const cut = cleanPrompt('<relay from="coordinator"><note>Rework the import')
  assert.equal(cut.text, 'Rework the import')
  assert.equal(cut.origin, 'coordinator')
})

test('a scheduled task is named by its name, not by its instructions', () => {
  const raw = '<scheduled-task name="weekly-report" file="/x/SKILL.md">\nThis is an automated run…'
  assert.deepEqual(cleanPrompt(raw), { text: 'weekly-report', origin: 'scheduled' })
})

test("a client's notices are passed over for what was typed after them", () => {
  const raw =
    '<system-reminder>\nYou are in a worktree.\n</system-reminder>\n' +
    '<ide_selection>lines 1 to 2</ide_selection>\n\nBackground (from the session that started this one):\nMove the queue to its own package.'
  assert.equal(cleanPrompt(raw).text, 'Move the queue to its own package.')
})

test('a record holding only a notice has nothing to show', () => {
  assert.equal(cleanPrompt('<local-command-caveat>Caveat: …</local-command-caveat>').text, '')
  // An unclosed block is left as it is rather than guessed at.
  assert.match(
    cleanPrompt('<browser_instruction># Browser automation').text,
    /^<browser_instruction>/,
  )
})

test('a slash command reads as it was typed', () => {
  const raw =
    '<command-message>review</command-message>\n<command-name>/review</command-name>\n<command-args>12</command-args>'
  assert.equal(cleanPrompt(raw).text, '/review 12')
})

test('a long prompt is cut to a few lines', () => {
  const text = cleanPrompt('word '.repeat(200)).text
  assert.equal(text.length, 301)
  assert.ok(text.endsWith('…'))
})

test('a title someone set wins over a generated one, and the latest of a kind wins', () => {
  const records = [
    { type: 'custom-title', customTitle: 'First name' },
    { type: 'ai-title', aiTitle: 'Generated' },
    { type: 'agent-name', agentName: 'worker-2' },
    { type: 'custom-title', customTitle: ' Renamed ' },
    { type: 'user', message: {} },
  ]
  assert.equal(recordedTitle(records), 'Renamed')
  assert.equal(recordedTitle(records.slice(1, 3)), 'Generated')
  assert.equal(recordedTitle([{ type: 'agent-name', agentName: 'worker-2' }]), 'worker-2')
  assert.equal(recordedTitle([{ type: 'custom-title', customTitle: '  ' }]), null)
  assert.deepEqual(records.map(isTitleRecord), [true, true, true, true, false])
})
