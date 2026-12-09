#!/usr/bin/env node
import fs from 'fs'
import { fileURLToPath } from 'url'
import { defaultHome } from './server/paths'
import { serveContextViewer } from './server/server'
import {
  audit,
  cleanup,
  context,
  doctor,
  fix,
  memory,
  promote,
  why,
  type Options,
} from './commands'
import { resolveHome } from './server/paths'

const DEFAULT_PORT = 4700
const DEFAULT_HOST = '127.0.0.1'

const USAGE = `claude-context-viewer — see every layer Claude Code loads into a session

Usage
  claude-context-viewer [options]            open the page
  claude-context-viewer <command> [options]  the same findings on the terminal

Commands
  cleanup              what in the Claude folder is probably no longer needed
                       --prompt prints the prompt that tidies it, for Claude Code
  memory [project]     what does not add up in a project's memory; with no project
                       outside one, or with --all, a count for every project
                       --prompt prints the prompt that fixes it
  audit [project]      ask Claude to audit the memory for contradictions and
                       stale facts, in a terminal session you drive
                       --run   print a report instead, with tools that only read
                       --open  open it in the Claude app instead
  promote [project]    ask Claude which memories belong in the repository
                       (CLAUDE.md, a rule, the docs) and which stay; same
                       --run, --open and --prompt as audit
  fix [project]        the memory fix prompt, run the same way (--open, --prompt)
  context [session]    the weight of each layer a session loaded; the newest
                       session of the project by default
  why <file>           whether a CLAUDE.md, rule or memory file is loaded, when,
                       and for which projects
  doctor               a one-screen check-up of the Claude folder

  A project is a directory (the current one by default), a folder name under
  projects/, or a project's name. cleanup, memory, why and doctor exit 1 when
  they find something, 0 when they do not.

Options
      --home <dir>    the Claude folder (default: ${defaultHome()})
      --project <p>   the project, for context, why and doctor
      --json          machine-readable output
      --lang <en|fr>  the language of the prompts (default: from LANG)
  -p, --port <n>      port to serve on (default: ${DEFAULT_PORT}, or the next free one)
      --host <host>   host to bind (default: ${DEFAULT_HOST})
      --no-open       do not open the page in the browser
  -h, --help          show this message
  -v, --version       show the version

The page opens on a picker offering ${defaultHome()} and any other Claude
folder found; set CLAUDE_CONFIG_DIR to change the default. Nothing is written:
changes happen only through the prompts, in a Claude Code session you watch.
`

const readVersion = () => {
  const manifest = fileURLToPath(new URL('../package.json', import.meta.url))
  const raw: unknown = JSON.parse(fs.readFileSync(manifest, 'utf8'))
  return raw && typeof raw === 'object' && 'version' in raw && typeof raw.version === 'string'
    ? raw.version
    : '0.0.0'
}

const valueOf = (argv: string[], ...names: string[]) => {
  for (const name of names) {
    const index = argv.indexOf(name)
    if (index !== -1) return argv[index + 1]
  }
  return undefined
}

const has = (argv: string[], ...names: string[]) => names.some((name) => argv.includes(name))

const COMMANDS = { cleanup, memory, audit, promote, fix, context, why, doctor } as const
const VALUED = new Set(['--home', '--project', '--lang', '-p', '--port', '--host'])

const lang = (argv: string[]): Options['lang'] => {
  const asked = valueOf(argv, '--lang') ?? process.env.LC_ALL ?? process.env.LANG ?? ''
  return asked.toLowerCase().startsWith('fr') ? 'fr' : 'en'
}

/** A subcommand's own arguments: what is left once the options and their values are taken out. */
const positionals = (argv: string[]) =>
  argv.filter((arg, index) => !arg.startsWith('-') && !VALUED.has(argv[index - 1] ?? ''))

const runCommand = async (name: keyof typeof COMMANDS, argv: string[]) => {
  const home = resolveHome(valueOf(argv, '--home') ?? null)
  if (!home) {
    console.error('✗ no Claude folder there — expected one holding a projects/ directory')
    return 2
  }
  const [, ...args] = positionals(argv)
  const takesProject = name === 'memory' || name === 'audit' || name === 'promote' || name === 'fix'
  return COMMANDS[name]({
    home,
    args,
    json: has(argv, '--json'),
    lang: lang(argv),
    flags: new Set(argv.filter((arg) => arg.startsWith('--'))),
    project: valueOf(argv, '--project') ?? (takesProject ? args[0] : undefined),
  })
}

export const run = (argv = process.argv.slice(2)): number | null | Promise<number> => {
  const command = positionals(argv)[0]
  if (command && command in COMMANDS && !has(argv, '-h', '--help'))
    return runCommand(command as keyof typeof COMMANDS, argv)
  if (command) {
    console.error(`✗ unknown command: ${command}\n`)
    console.error(USAGE)
    return 2
  }
  if (has(argv, '-h', '--help')) {
    console.log(USAGE)
    return 0
  }
  if (has(argv, '-v', '--version')) {
    console.log(readVersion())
    return 0
  }

  const port = Number(valueOf(argv, '-p', '--port') ?? DEFAULT_PORT)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    console.error(`✗ invalid port: ${valueOf(argv, '-p', '--port')}`)
    return 1
  }

  serveContextViewer({
    port,
    host: valueOf(argv, '--host') ?? DEFAULT_HOST,
    version: readVersion(),
    open: !has(argv, '--no-open'),
    // A port asked for is that port or nothing; the default may step past a busy one.
    fallback: valueOf(argv, '-p', '--port') === undefined,
  })
  return null
}

// An exit code rather than process.exit(): exiting at once cuts off output still being written to
// a pipe, and a long --json report is exactly that.
const code = run()
if (code instanceof Promise) void code.then((done) => (process.exitCode = done))
else if (code !== null) process.exitCode = code
