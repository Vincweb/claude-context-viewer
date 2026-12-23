#!/usr/bin/env node
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { commandHelp, parseArgs, usage, type CommandName, type Parsed } from './args'
import { audit, cleanup, doctor, fix, memory, promote, why } from './commands'
import { context, sessions } from './sessions'
import { defaultHome, resolveHome } from './server/paths'
import { serveContextViewer } from './server/server'

const DEFAULT_PORT = 4700
const DEFAULT_HOST = '127.0.0.1'

/** The name this was run under, so the help shows the command as it was typed. */
const BIN = path.basename(process.argv[1] ?? '') === 'ccv' ? 'ccv' : 'claude-context-viewer'

const readVersion = () => {
  const manifest = fileURLToPath(new URL('../package.json', import.meta.url))
  const raw: unknown = JSON.parse(fs.readFileSync(manifest, 'utf8'))
  return raw && typeof raw === 'object' && 'version' in raw && typeof raw.version === 'string'
    ? raw.version
    : '0.0.0'
}

const RUNNERS = { cleanup, memory, audit, promote, fix, sessions, context, why, doctor } as const

const TAKES_PROJECT: CommandName[] = ['memory', 'audit', 'promote', 'fix', 'sessions']

const runCommand = async (name: CommandName, parsed: Parsed) => {
  const home = resolveHome(parsed.values.get('--home') ?? null)
  if (!home) {
    console.error('✗ no Claude folder there — expected one holding a projects/ directory')
    return 2
  }
  return RUNNERS[name]({
    home,
    args: parsed.args,
    json: parsed.flags.has('--json'),
    flags: parsed.flags,
    project:
      parsed.values.get('--project') ?? (TAKES_PROJECT.includes(name) ? parsed.args[0] : undefined),
  })
}

export const run = (argv = process.argv.slice(2)): number | null | Promise<number> => {
  const parsed = parseArgs(argv)
  if (parsed.problems.length > 0) {
    for (const problem of parsed.problems) console.error(`✗ ${problem}`)
    // The one line that says where to look, rather than the whole help scrolling the error away.
    console.error(
      parsed.command
        ? `Run \`${BIN} ${parsed.command} --help\` for its options.`
        : `Run \`${BIN} --help\` for the commands.`,
    )
    return 2
  }
  if (parsed.help) {
    const about = { bin: BIN, home: defaultHome(), port: DEFAULT_PORT, host: DEFAULT_HOST }
    console.log(parsed.command ? commandHelp(parsed.command, about) : usage(about))
    return 0
  }
  if (parsed.flags.has('--version')) {
    console.log(readVersion())
    return 0
  }
  if (parsed.command) return runCommand(parsed.command, parsed)

  const asked = parsed.values.get('--port')
  const port = Number(asked ?? DEFAULT_PORT)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    console.error(`✗ invalid port: ${asked}`)
    return 2
  }

  serveContextViewer({
    port,
    host: parsed.values.get('--host') ?? DEFAULT_HOST,
    version: readVersion(),
    open: !parsed.flags.has('--no-open'),
    // A port asked for is that port or nothing; the default may step past a busy one.
    fallback: asked === undefined,
  })
  return null
}

// An exit code rather than process.exit(): exiting at once cuts off output still being written to
// a pipe, and a long --json report is exactly that.
const code = run()
if (code instanceof Promise) void code.then((done) => (process.exitCode = done))
else if (code !== null) process.exitCode = code
