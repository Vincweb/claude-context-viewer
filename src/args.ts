/**
 * The command line, read without running anything: which command, its arguments, its options, and
 * what in it this version does not know. Kept apart from `cli.ts`, which runs as soon as it is
 * imported, so the reading can be tested on its own.
 */

export const COMMAND_NAMES = [
  'doctor',
  'cleanup',
  'memory',
  'fix',
  'audit',
  'promote',
  'sessions',
  'context',
  'why',
] as const

export type CommandName = (typeof COMMAND_NAMES)[number]

type Flag = {
  name: string
  short?: string
  /** What the option takes, as the help names it. Absent for a switch. */
  value?: string
  help: string
}

type CommandHelp = {
  /** Its arguments as the usage line shows them: `[project]`, `<file>`. */
  args: string
  summary: string
  flags: Flag[]
  notes: string[]
}

const JSON_FLAG: Flag = { name: '--json', help: 'machine-readable output' }
const PROMPT: Flag = { name: '--prompt', help: 'print the prompt instead of running it' }
const OPEN: Flag = { name: '--open', help: 'open the prompt in the Claude app instead' }
const RUN: Flag = {
  name: '--run',
  help: 'print a report instead, with tools that only read',
}
const project = (help: string): Flag => ({ name: '--project', value: 'p', help })

const A_PROJECT =
  "A project is a directory (the current one by default), a folder name under\nprojects/, or a project's name."

export const COMMANDS: Record<CommandName, CommandHelp> = {
  doctor: {
    args: '',
    summary: 'a one-screen check-up of the Claude folder',
    flags: [
      project('whose skills and agents to weigh (default: the current directory)'),
      JSON_FLAG,
    ],
    notes: ['Exits 1 when something needs a look, 0 when nothing does.'],
  },
  cleanup: {
    args: '',
    summary: 'what in the Claude folder is probably no longer needed',
    flags: [
      { name: '--prompt', help: 'print the prompt that tidies it, to paste into Claude Code' },
      JSON_FLAG,
    ],
    notes: ['Exits 1 when there is something to tidy, 0 when there is not.'],
  },
  memory: {
    args: '[project]',
    summary: "what does not add up in a project's memory",
    flags: [
      { name: '--all', help: 'a count for every project (the default outside a project)' },
      { name: '--prompt', help: 'print the prompt that fixes it' },
      project('the project, instead of the argument'),
      JSON_FLAG,
    ],
    notes: [A_PROJECT, 'Exits 1 when something does not add up, 0 when everything does.'],
  },
  fix: {
    args: '[project]',
    summary: 'run the memory fix prompt in a Claude Code session you drive',
    flags: [OPEN, PROMPT, project('the project, instead of the argument')],
    notes: [A_PROJECT],
  },
  audit: {
    args: '[project]',
    summary: 'ask Claude to audit the memory for contradictions and stale facts',
    flags: [RUN, OPEN, PROMPT, project('the project, instead of the argument')],
    notes: [A_PROJECT, 'Without an option, the audit runs in a terminal session you drive.'],
  },
  promote: {
    args: '[project]',
    summary: 'ask Claude which memories belong in the repository and which stay',
    flags: [RUN, OPEN, PROMPT, project('the project, instead of the argument')],
    notes: [A_PROJECT, 'Without an option, the sorting runs in a terminal session you drive.'],
  },
  sessions: {
    args: '[project]',
    summary: "a project's sessions, with the window the API measured for each",
    flags: [project('the project, instead of the argument'), JSON_FLAG],
    notes: [A_PROJECT, 'The start of an id is enough for `context`.'],
  },
  context: {
    args: '[session]',
    summary: 'the window a session filled, as measured, and the weight of each layer in it',
    flags: [project('whose newest session to weigh (default: the current directory)'), JSON_FLAG],
    notes: ['A session is its id, or the start of it. Without one, the newest of the project.'],
  },
  why: {
    args: '<file>',
    summary: 'whether a CLAUDE.md, rule or memory file is loaded, and for which projects',
    flags: [project('the project to look at first'), JSON_FLAG],
    notes: ['Exits 0 when at least one project loads the file, 1 when none does.'],
  },
}

const HOME: Flag = { name: '--home', value: 'dir', help: 'the Claude folder' }
const HELP: Flag = { name: '--help', short: '-h', help: 'show this message' }
const VERSION: Flag = { name: '--version', short: '-v', help: 'show the version' }
// --lang is gone (the terminal speaks English; only the page offers French) but still takes its
// value, so an old `--lang fr` is ignored instead of read as a project or refused.
const LANG: Flag = { name: '--lang', value: 'code', help: '' }

/** Options of the bare command, which serves the page. */
const SERVE: Flag[] = [
  { name: '--port', short: '-p', value: 'n', help: 'port to serve on' },
  { name: '--host', value: 'host', help: 'host to bind' },
  { name: '--no-open', help: 'do not open the page in the browser' },
]

const EVERYWHERE: Flag[] = [HOME, HELP, VERSION, LANG]

const allowedFor = (command: CommandName | null) => [
  ...(command ? COMMANDS[command].flags : SERVE),
  ...EVERYWHERE,
]

const ALL_FLAGS = [...Object.values(COMMANDS).flatMap((one) => one.flags), ...SERVE, ...EVERYWHERE]

/** `-p` and `--port=1` both read as `--port`. */
const flagNamed = (token: string, among: Flag[]) => {
  const name = token.startsWith('--') ? (token.split('=')[0] ?? token) : token
  return among.find((flag) => flag.name === name || flag.short === name) ?? null
}

/** How many single-character edits separate two words. */
const distance = (a: string, b: string) => {
  let row = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i]
    for (let j = 1; j <= b.length; j += 1) {
      const swap = a[i - 1] === b[j - 1] ? 0 : 1
      next.push(Math.min((row[j] ?? 0) + 1, (next[j - 1] ?? 0) + 1, (row[j - 1] ?? 0) + swap))
    }
    row = next
  }
  return row[b.length] ?? 0
}

/** The candidate a typo most likely meant, when one is close enough to be worth offering. */
export const closest = (word: string, candidates: readonly string[]) => {
  const ranked = candidates
    .map((candidate) => ({ candidate, edits: distance(word.toLowerCase(), candidate) }))
    .sort((a, b) => a.edits - b.edits)
  const best = ranked[0]
  // One slip in a short word, two in a longer one: past that, any word resembles some command.
  return best && best.edits <= (best.candidate.length <= 4 ? 1 : 2) ? best.candidate : null
}

export type Parsed = {
  command: CommandName | null
  /** A command's own arguments: what is left once the options and their values are taken out. */
  args: string[]
  /** The switches given, by their long name. */
  flags: Set<string>
  /** The options that take a value, by their long name. */
  values: Map<string, string>
  /** `--help`, or `help` typed as a command. */
  help: boolean
  /** What cannot be run as typed, in words. Empty when the line is sound. */
  problems: string[]
}

/** What a command is run with, once the line is read and the Claude folder found. */
export type Options = {
  home: string
  args: string[]
  json: boolean
  flags: Set<string>
  project: string | undefined
}

const meant = (word: string, candidates: readonly string[]) => {
  const guess = closest(word, candidates)
  return guess ? ` Did you mean ${guess}?` : ''
}

/**
 * Whether a token is an option. A long one starts with two dashes and a short one is a dash and a
 * letter; anything else is a word, so a folder name under projects/, which always starts with a
 * dash, can be given as it is.
 */
const isOption = (token: string) => token.startsWith('--') || /^-[a-zA-Z]$/.test(token)

/** Whether the option's value is the next token, rather than written after an `=`. */
const takesNext = (token: string) => !token.includes('=') && !!flagNamed(token, ALL_FLAGS)?.value

/** The words that are not options: the command first, then its arguments. */
const wordsOf = (argv: string[]) => {
  const words: string[] = []
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index] ?? ''
    if (!isOption(token)) words.push(token)
    // An option's value is not a word, whichever command the option turns out to belong to.
    else if (takesNext(token)) index += 1
  }
  return words
}

/** Reads the option at `index` into `parsed`, and returns the index of its last token. */
const readOption = (parsed: Parsed, argv: string[], index: number) => {
  const token = argv[index] ?? ''
  const allowed = allowedFor(parsed.command)
  const flag = flagNamed(token, allowed)
  // A value is stepped over even when its option is refused, or it would be read as one more.
  const end = takesNext(token) ? index + 1 : index
  if (!flag) {
    const where = parsed.command ? ` for ${parsed.command}` : ''
    const names = allowed.flatMap((one) => (one.help ? [one.name] : []))
    parsed.problems.push(`unknown option${where}: ${token}.${meant(token, names)}`)
    return end
  }
  if (!flag.value) {
    parsed.flags.add(flag.name)
    return end
  }
  const value = token.includes('=') ? token.slice(token.indexOf('=') + 1) : argv[index + 1]
  if (!value || value.startsWith('--')) {
    parsed.problems.push(`${flag.name} needs a value`)
    return index
  }
  parsed.values.set(flag.name, value)
  return end
}

export const parseArgs = (argv: string[]): Parsed => {
  const words = wordsOf(argv)
  const asksHelp = words[0] === 'help'
  const [first, ...args] = asksHelp ? words.slice(1) : words
  const command = COMMAND_NAMES.find((name) => name === first) ?? null
  const parsed: Parsed = {
    command,
    args,
    flags: new Set(),
    values: new Map(),
    help: asksHelp,
    problems: [],
  }
  if (first && !command)
    parsed.problems.push(`unknown command: ${first}.${meant(first, COMMAND_NAMES)}`)

  if (command) {
    const takes = COMMANDS[command].args ? 1 : 0
    if (args.length > takes)
      parsed.problems.push(
        takes === 0
          ? `${command} takes no argument: ${args.join(' ')}`
          : `${command} takes one argument, not ${args.length}: ${args.join(' ')}`,
      )
  }

  for (let index = 0; index < argv.length; index += 1)
    if (isOption(argv[index] ?? '')) index = readOption(parsed, argv, index)
  parsed.help ||= parsed.flags.has('--help')
  return parsed
}

const pad = (value: string, width: number) => value.padEnd(width)

const flagLine = (flag: Flag) => {
  const short = flag.short ? `${flag.short}, ` : '    '
  const name = flag.value ? `${flag.name} <${flag.value}>` : flag.name
  return `  ${short}${pad(name, 16)}${flag.help}`
}

type HelpContext = {
  /** The name the command was run under: the full one, or `ccv`. */
  bin: string
  home: string
  port: number
  host: string
}

/** What `--help` prints on its own: the commands in a line each, and the options of the page. */
export const usage = ({ bin, home, port, host }: HelpContext) => {
  const defaults: Record<string, string> = {
    '--home': ` (default: ${home})`,
    '--port': ` (default: ${port}, or the next free one)`,
    '--host': ` (default: ${host})`,
  }
  const widest = Math.max(...COMMAND_NAMES.map((name) => `${name} ${COMMANDS[name].args}`.length))
  return [
    'claude-context-viewer — see every layer Claude Code loads into a session',
    '',
    'Usage',
    `  ${bin} [options]             open the page`,
    `  ${bin} <command> [options]   the same findings on the terminal`,
    '',
    'Commands',
    ...COMMAND_NAMES.map(
      (name) => `  ${pad(`${name} ${COMMANDS[name].args}`, widest + 3)}${COMMANDS[name].summary}`,
    ),
    `  ${pad('help [command]', widest + 3)}this message, or a command's own`,
    '',
    `  Run \`${bin} <command> --help\` for a command's options. \`ccv\` is the same`,
    '  program under a shorter name.',
    '',
    'Options',
    // `--home` is a command's option: the page offers every Claude folder it finds instead.
    ...[{ ...HOME, help: 'the Claude folder a command reads' }, ...SERVE, HELP, VERSION].map(
      (flag) => flagLine({ ...flag, help: `${flag.help}${defaults[flag.name] ?? ''}` }),
    ),
    '',
    `The page opens on a picker offering ${home} and any other Claude`,
    'folder found; set CLAUDE_CONFIG_DIR to change the default. Nothing is written:',
    'changes happen only through the prompts, in a Claude Code session you watch.',
  ].join('\n')
}

/** What `<command> --help` prints: that command alone, with every option it takes. */
export const commandHelp = (name: CommandName, { bin, home }: HelpContext) => {
  const command = COMMANDS[name]
  const flags = [...command.flags, { ...HOME, help: `${HOME.help} (default: ${home})` }]
  return [
    `${bin} ${name} — ${command.summary}`,
    '',
    'Usage',
    `  ${bin} ${name}${command.args ? ` ${command.args}` : ''} [options]`,
    '',
    'Options',
    ...flags.map(flagLine),
    ...command.notes.flatMap((note) => ['', ...note.split('\n').map((line) => `  ${line}`)]),
  ].join('\n')
}
