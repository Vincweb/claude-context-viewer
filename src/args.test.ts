import assert from 'node:assert/strict'
import { test } from 'node:test'
import { closest, commandHelp, COMMAND_NAMES, parseArgs, usage } from './args'

const about = { bin: 'ccv', home: '/home/me/.claude', port: 4700, host: '127.0.0.1' }

test('a command, its arguments and its options are told apart', () => {
  const parsed = parseArgs(['memory', 'app', '--json', '--home', '/tmp/claude'])
  assert.equal(parsed.command, 'memory')
  assert.deepEqual(parsed.args, ['app'])
  assert.ok(parsed.flags.has('--json'))
  assert.equal(parsed.values.get('--home'), '/tmp/claude')
  assert.deepEqual(parsed.problems, [])
})

test("an option's value is never read as the command or an argument", () => {
  const parsed = parseArgs(['--home', 'doctor', 'why', 'CLAUDE.md', '--project=app'])
  assert.equal(parsed.command, 'why')
  assert.deepEqual(parsed.args, ['CLAUDE.md'])
  assert.equal(parsed.values.get('--home'), 'doctor')
  assert.equal(parsed.values.get('--project'), 'app')
})

test('--help after a command asks for that command, and so does `help <command>`', () => {
  for (const argv of [
    ['doctor', '--help'],
    ['doctor', '-h'],
    ['help', 'doctor'],
  ]) {
    const parsed = parseArgs(argv)
    assert.equal(parsed.command, 'doctor', argv.join(' '))
    assert.ok(parsed.help, argv.join(' '))
    assert.deepEqual(parsed.problems, [], argv.join(' '))
  }
  const bare = parseArgs(['help'])
  assert.equal(bare.command, null)
  assert.ok(bare.help)
})

test('an unknown command is refused, with the one it resembles', () => {
  assert.deepEqual(parseArgs(['docter']).problems, [
    'unknown command: docter. Did you mean doctor?',
  ])
  assert.deepEqual(parseArgs(['zzzzzz']).problems, ['unknown command: zzzzzz.'])
})

test('an unknown option is refused, and one of another command says where it is not', () => {
  assert.deepEqual(parseArgs(['doctor', '--jsno']).problems, [
    'unknown option for doctor: --jsno. Did you mean --json?',
  ])
  // --run belongs to audit and promote: fix must not take it silently.
  assert.match(parseArgs(['fix', '--run']).problems[0] ?? '', /^unknown option for fix: --run/)
  // --port serves the page; a command has no use for it, and its value is not an argument.
  const parsed = parseArgs(['context', '--port', '4701'])
  assert.equal(parsed.problems.length, 1)
  assert.deepEqual(parsed.args, [])
})

test('a folder name under projects/ starts with a dash and is still an argument', () => {
  const parsed = parseArgs(['memory', '-Users-me-app', '--json'])
  assert.deepEqual(parsed.args, ['-Users-me-app'])
  assert.deepEqual(parsed.problems, [])
  assert.equal(
    parseArgs(['fix', '--project', '-Users-me-app']).values.get('--project'),
    '-Users-me-app',
  )
})

test('more arguments than a command takes are refused rather than dropped', () => {
  assert.deepEqual(parseArgs(['doctor', 'app']).problems, ['doctor takes no argument: app'])
  assert.deepEqual(parseArgs(['memory', 'app', 'api']).problems, [
    'memory takes one argument, not 2: app api',
  ])
})

test('an option that takes a value says so when none follows', () => {
  assert.deepEqual(parseArgs(['doctor', '--home']).problems, ['--home needs a value'])
  assert.deepEqual(parseArgs(['--port', '--no-open']).problems, ['--port needs a value'])
})

test('the page takes its own options, short or long, and an old --lang is ignored', () => {
  const parsed = parseArgs(['-p', '4701', '--no-open', '--lang', 'fr'])
  assert.equal(parsed.command, null)
  assert.equal(parsed.values.get('--port'), '4701')
  assert.ok(parsed.flags.has('--no-open'))
  assert.deepEqual(parsed.args, [])
  assert.deepEqual(parsed.problems, [])
})

test('a suggestion is offered for a slip, not for any word', () => {
  assert.equal(closest('memroy', COMMAND_NAMES), 'memory')
  assert.equal(closest('wyh', COMMAND_NAMES), null)
  assert.equal(closest('whi', COMMAND_NAMES), 'why')
  assert.equal(closest('projects', COMMAND_NAMES), null)
  assert.equal(closest('session', COMMAND_NAMES), 'sessions')
})

test('the help names every command, and a command its own options', () => {
  const all = usage(about)
  for (const name of COMMAND_NAMES) assert.match(all, new RegExp(`\\n  ${name}\\b`))
  assert.match(all, /ccv <command> --help/)

  const audit = commandHelp('audit', about)
  assert.match(audit, /^ccv audit — /)
  assert.match(audit, /--run/)
  assert.match(audit, /--home <dir>/)
  assert.doesNotMatch(audit, /--port/)
  // `why` reads like grep: found is 0. The help said the reverse for a long time.
  assert.match(commandHelp('why', about), /Exits 0 when at least one project loads the file/)
})
