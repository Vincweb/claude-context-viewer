import fs from 'fs'
import os from 'os'
import path from 'path'
import type { InstructionSource } from '../shared/types'

/** Where an organisation's pushed settings live, per platform. Instructions can arrive this way. */
const MANAGED_SETTINGS = [
  '/Library/Application Support/ClaudeCode/managed-settings.json',
  '/etc/claude-code/managed-settings.json',
  'C:\\ProgramData\\ClaudeCode\\managed-settings.json',
]

/** The organisation's own CLAUDE.md, loaded first and never excludable. */
const MANAGED_CLAUDE_MD = [
  '/Library/Application Support/ClaudeCode/CLAUDE.md',
  '/etc/claude-code/CLAUDE.md',
  'C:\\Program Files\\ClaudeCode\\CLAUDE.md',
]

/** The built-in plugin that reads AGENTS.md, under its current id and the one before 2.1.285. */
const AGENTS_PLUGIN_IDS = ['cc-plugin-agents-md@builtin', 'agents-md@builtin']

/** The "Project instructions" setting, and what each value lets in. */
export type AgentsMode =
  'claude-md-or-agents-md' | 'claude-md-and-agents-md' | 'claude-md' | 'managed-only'

const AGENTS_MODES = new Set<AgentsMode>([
  'claude-md-or-agents-md',
  'claude-md-and-agents-md',
  'claude-md',
  'managed-only',
])

const SKIP = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  'coverage',
  '.next',
  '.turbo',
  '.cache',
  'vendor',
])

/** The files a subdirectory can bring in, the first time Claude touches something under it. */
const NESTED_NAMES = new Set(['CLAUDE.md', 'CLAUDE.local.md', 'AGENTS.md'])

/** Deep enough for a monorepo's `apps/x/y`, shallow enough not to walk a whole disk. */
const MAX_DEPTH = 6
const MAX_FILES = 200

/** `@imports` resolve recursively, up to this many hops from the file that started it. */
const MAX_IMPORT_HOPS = 4

/**
 * A file loaded on demand is cut to its start past this size — the figure for a 200K window,
 * the smallest there is. Larger windows allow more, so this is a warning, not a verdict.
 */
const ON_DEMAND_LIMIT = 40_000

const sizeOf = (file: string) => {
  try {
    return fs.statSync(file).size
  } catch {
    return 0
  }
}

const isFile = (file: string) => {
  try {
    return fs.statSync(file).isFile()
  } catch {
    return false
  }
}

const isDirectory = (dir: string) => {
  try {
    return fs.statSync(dir).isDirectory()
  } catch {
    return false
  }
}

/** Big enough for any instructions file anyone should have; a cap so a stray blob cannot hurt. */
const MAX_CONTENT = 256 * 1024

const contentOf = (file: string) => {
  try {
    const raw = fs.readFileSync(file, 'utf8')
    return raw.length > MAX_CONTENT ? `${raw.slice(0, MAX_CONTENT)}\n…` : raw
  } catch {
    return null
  }
}

const readJson = (file: string): Record<string, unknown> | null => {
  try {
    const parsed: unknown = JSON.parse(fs.readFileSync(file, 'utf8'))
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null
  } catch {
    return null
  }
}

const recordAt = (value: unknown, key: string) => {
  if (typeof value !== 'object' || value === null) return null
  const inner = (value as Record<string, unknown>)[key]
  return typeof inner === 'object' && inner !== null ? (inner as Record<string, unknown>) : null
}

const expandTilde = (value: string) =>
  value === '~' || value.startsWith('~/') ? path.join(os.homedir(), value.slice(1)) : value

/**
 * `claudeMdExcludes` globs, matched against absolute paths: `**` crosses folders, `*` and `?`
 * stay within one. Enough of glob for the patterns people write here, without a dependency.
 */
export const globToRegExp = (glob: string) => {
  let out = ''
  const source = expandTilde(glob)
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index]!
    if (char === '*' && source[index + 1] === '*') {
      const slash = source[index + 2] === '/'
      out += slash ? '(?:.*/)?' : '.*'
      index += slash ? 2 : 1
    } else if (char === '*') out += '[^/]*'
    else if (char === '?') out += '[^/]'
    else out += /[.+^${}()|[\]\\]/.test(char) ? `\\${char}` : char
  }
  return new RegExp(`^${out}$`)
}

/**
 * The settings that shape which instruction files load. Managed settings are read but not
 * merged in a fixed order beyond "managed wins", which is the only precedence that matters here.
 */
const readSettings = (home: string, cwd: string | null) => {
  const managedFile = MANAGED_SETTINGS.find((file) => fs.existsSync(file)) ?? null
  const managed = managedFile ? readJson(managedFile) : null
  const user = readJson(path.join(home, 'settings.json'))
  const project = cwd ? readJson(path.join(cwd, '.claude', 'settings.json')) : null
  const local = cwd ? readJson(path.join(cwd, '.claude', 'settings.local.json')) : null
  // Pushed by the server rather than installed on the machine; same standing as managed.
  const remote = readJson(path.join(home, 'remote-settings.json'))

  // `claudeMdExcludes` merges across every layer.
  const excludes = [managed, remote, user, project, local]
    .flatMap((one): unknown[] =>
      Array.isArray(one?.claudeMdExcludes) ? (one.claudeMdExcludes as unknown[]) : [],
    )
    .filter((one): one is string => typeof one === 'string')

  // The "Project instructions" setting is only honoured in user and managed settings.
  const modeIn = (settings: Record<string, unknown> | null) => {
    const configs = recordAt(settings, 'pluginConfigs')
    for (const id of AGENTS_PLUGIN_IDS) {
      const value = recordAt(recordAt(configs, id), 'options')?.instructionFiles
      if (typeof value === 'string' && AGENTS_MODES.has(value as AgentsMode))
        return value as AgentsMode
    }
    return null
  }
  const agentsMode: AgentsMode =
    modeIn(managed) ?? modeIn(remote) ?? modeIn(user) ?? 'claude-md-or-agents-md'

  const claudeMdKeys = [
    { from: managedFile, value: managed?.claudeMd },
    { from: path.join(home, 'remote-settings.json'), value: remote?.claudeMd },
  ].filter(
    (one): one is { from: string; value: string } =>
      typeof one.from === 'string' && typeof one.value === 'string' && one.value.trim() !== '',
  )

  return { managedFile, excludes, agentsMode, claudeMdKeys }
}

/** The folders above `cwd`, nearest last, stopping short of the filesystem root. */
const ancestorsOf = (cwd: string) => {
  const found: string[] = []
  let dir = path.dirname(cwd)
  while (path.dirname(dir) !== dir) {
    found.unshift(dir)
    dir = path.dirname(dir)
  }
  return found
}

/** A rule's `paths:` frontmatter, as a YAML list or a comma-separated string. */
export const rulePaths = (raw: string) => {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw)
  if (!match?.[1]) return null
  const lines = match[1].split(/\r?\n/)
  const at = lines.findIndex((line) => /^paths\s*:/.test(line))
  if (at < 0) return null
  const unquote = (value: string) => value.trim().replace(/^['"]|['"]$/g, '')
  const inline = lines[at]!.replace(/^paths\s*:/, '').trim()
  if (inline) {
    const list = inline.replace(/^\[|\]$/g, '')
    const items = list.split(',').map(unquote).filter(Boolean)
    return items.length > 0 ? items : null
  }
  const items: string[] = []
  for (const line of lines.slice(at + 1)) {
    const item = /^\s*-\s*(.+)$/.exec(line)
    if (!item) break
    items.push(unquote(item[1]!))
  }
  return items.length > 0 ? items : null
}

/** Every `.md` under a rules folder, recursively. */
const rulesIn = (dir: string) => {
  const found: string[] = []
  const visit = (at: string, depth: number) => {
    if (depth > MAX_DEPTH || found.length >= MAX_FILES) return
    let entries: fs.Dirent[]
    try {
      entries = fs.readdirSync(at, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      const full = path.join(at, entry.name)
      if (entry.isDirectory()) visit(full, depth + 1)
      else if (entry.name.endsWith('.md') && isFile(full)) found.push(full)
    }
  }
  visit(dir, 0)
  return found.sort()
}

/**
 * `@path` pulls another file in, written alone on a line or inside a sentence. Code spans and
 * fenced blocks are not read for them, `\ ` escapes a space, and `~` is the home directory.
 * One on its own line is listed even when the file is missing — that is a broken import worth
 * seeing. One inside a sentence is only taken when the file exists, so a handle or a package
 * name in prose is not mistaken for one.
 */
export const importsIn = (file: string) => {
  let raw: string
  try {
    raw = fs.readFileSync(file, 'utf8')
  } catch {
    return []
  }
  const resolve = (target: string) =>
    target.startsWith('~')
      ? path.join(os.homedir(), target.slice(1))
      : path.resolve(path.dirname(file), target)

  const found: string[] = []
  let fenced = false
  for (const line of raw.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) {
      fenced = !fenced
      continue
    }
    if (fenced) continue
    const prose = line.replace(/`[^`]*`/g, '')
    for (const match of prose.matchAll(/(^|\s)@((?:\\ |[^\s])+)/g)) {
      const written = match[2]!.replace(/\\ /g, ' ')
      const alone = prose.trim() === `@${match[2]}`
      if (alone) {
        found.push(resolve(written))
        continue
      }
      // Punctuation that ends a sentence is not part of the path.
      for (const candidate of [written, written.replace(/[.,;:!?)\]]+$/, '')]) {
        const target = resolve(candidate)
        if (isFile(target)) {
          found.push(target)
          break
        }
      }
    }
  }
  return [...new Set(found)]
}

const walkForNested = (root: string) => {
  const found: string[] = []
  let truncated = false

  const visit = (dir: string, depth: number) => {
    if (truncated || depth > MAX_DEPTH) return
    let entries: fs.Dirent[]
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      if (found.length >= MAX_FILES) {
        truncated = true
        return
      }
      if (entry.isFile() && NESTED_NAMES.has(entry.name) && dir !== root)
        found.push(path.join(dir, entry.name))
      else if (entry.isDirectory() && !SKIP.has(entry.name) && !entry.name.startsWith('.'))
        visit(path.join(dir, entry.name), depth + 1)
    }
  }

  visit(root, 0)
  return { found: found.sort(), truncated }
}

/** The CLAUDE.md-family files one folder can hold, in the order Claude Code concatenates them. */
const claudeFilesIn = (dir: string) =>
  [
    path.join(dir, 'CLAUDE.md'),
    path.join(dir, '.claude', 'CLAUDE.md'),
    path.join(dir, 'CLAUDE.local.md'),
  ].filter(isFile)

const agentsFilesIn = (dir: string) =>
  [path.join(dir, 'AGENTS.md'), path.join(dir, '.claude', 'AGENTS.md')].filter(isFile)

/**
 * Every file that can put instructions into a session in this project, whether or not one of the
 * transcripts we have actually carried it.
 *
 * The transcript is the record of what *was* injected; this is the record of what *can* be. Both
 * are needed to answer "why isn't my CLAUDE.md being read": a file that exists, is never seen in
 * any session, and holds nothing is a different problem from one that is missing — and one that
 * exists but a setting keeps out is a third.
 */
export const readInstructionSources = ({
  home,
  cwd,
  memoryIndex,
  seen,
}: {
  home: string
  cwd: string | null
  memoryIndex: string | null
  /** Paths observed in this project's transcripts, and in how many of them. */
  seen: Map<string, number>
}) => {
  const cwdExists = !!cwd && isDirectory(cwd)
  const settings = readSettings(home, cwdExists ? cwd : null)
  const excluded = settings.excludes.map(globToRegExp)
  const isExcluded = (file: string) => excluded.some((pattern) => pattern.test(file))
  const managedOnly = settings.agentsMode === 'managed-only'

  const sources: InstructionSource[] = []
  const listed = new Set<string>()
  const seenCount = (file: string) => seen.get(file) ?? 0
  const relative = (file: string) => {
    if (cwd && (file === cwd || file.startsWith(`${cwd}${path.sep}`)))
      return path.relative(cwd, file) || path.basename(file)
    return file.startsWith(os.homedir()) ? `~${file.slice(os.homedir().length)}` : file
  }

  // The text rides along with the row: these files are small, and the page opens them in place.
  const add = (
    source: Omit<InstructionSource, 'content' | 'seenInSessions' | 'patterns'> & {
      content?: string | null
      patterns?: string[] | null
    },
  ) => {
    if (listed.has(source.path)) return
    listed.add(source.path)
    sources.push({
      ...source,
      patterns: source.patterns ?? null,
      seenInSessions: seenCount(source.path),
      content:
        source.content !== undefined
          ? source.content
          : source.status === 'absent' || source.status === 'empty'
            ? null
            : contentOf(source.path),
    })
  }

  /**
   * A CLAUDE.md-family file, with the settings that can keep it out applied: managed-only lets
   * nothing but the organisation's files in, and `claudeMdExcludes` drops whatever it matches.
   */
  const addFile = (
    file: string,
    kind: InstructionSource['kind'],
    when: 'start' | 'on-demand',
    note: string | null,
    patterns: string[] | null = null,
  ) => {
    const size = sizeOf(file)
    const status: InstructionSource['status'] = managedOnly
      ? 'skipped'
      : isExcluded(file)
        ? 'skipped'
        : size === 0
          ? 'empty'
          : when
    add({
      kind,
      path: file,
      label: relative(file),
      status,
      chars: size,
      patterns,
      note: managedOnly
        ? 'kept out: the "Project instructions" setting loads managed files only'
        : isExcluded(file)
          ? 'kept out by claudeMdExcludes'
          : size === 0
            ? 'exists but is empty, so nothing is injected from it'
            : when === 'on-demand' && size > ON_DEMAND_LIMIT
              ? 'over 40,000 characters: on a 200K window Claude is only given its start'
              : note,
    })
  }

  // The organisation's, first: a file on the machine, and a `claudeMd` key in pushed settings.
  const managedFile = MANAGED_CLAUDE_MD.find(isFile)
  if (managedFile) {
    const size = sizeOf(managedFile)
    add({
      kind: 'managed',
      path: managedFile,
      label: managedFile,
      status: size === 0 ? 'empty' : 'start',
      chars: size,
      note: 'your organisation’s instructions, loaded first and never excludable',
    })
  }
  for (const key of settings.claudeMdKeys) {
    add({
      kind: 'managed',
      path: `${key.from}#claudeMd`,
      label: `${relative(key.from)} → claudeMd`,
      status: 'start',
      chars: key.value.length,
      content: key.value,
      note: 'your organisation’s instructions, set in its pushed settings',
    })
  }
  if (!managedFile && settings.claudeMdKeys.length === 0) {
    add({
      kind: 'managed',
      path: settings.managedFile ?? MANAGED_CLAUDE_MD[0]!,
      label: settings.managedFile ? 'managed settings' : 'managed CLAUDE.md',
      status: settings.managedFile ? 'start' : 'absent',
      chars: settings.managedFile ? sizeOf(settings.managedFile) : 0,
      note: settings.managedFile
        ? 'pushed by your organisation — read it to see what it enforces'
        : 'nothing pushed by an organisation on this machine',
    })
  }

  // Yours, for every project.
  const userFile = path.join(home, 'CLAUDE.md')
  if (isFile(userFile)) addFile(userFile, 'user', 'start', null)
  else
    add({
      kind: 'user',
      path: userFile,
      label: relative(userFile),
      status: 'absent',
      chars: 0,
      note: 'your own instructions for every project would go here',
    })

  const addRules = (dir: string, kind: 'rule' | 'user-rule') => {
    for (const rule of rulesIn(dir)) {
      const patterns = rulePaths(fs.readFileSync(rule, 'utf8'))
      addFile(
        rule,
        kind,
        patterns ? 'on-demand' : 'start',
        patterns
          ? 'loaded when Claude reads or edits a file matching its paths'
          : kind === 'user-rule'
            ? 'your rule, for every project'
            : 'a rule of this repository, loaded with every session',
        patterns,
      )
    }
  }
  addRules(path.join(home, 'rules'), 'user-rule')

  if (memoryIndex) {
    add({
      kind: 'memory-index',
      path: memoryIndex,
      label: 'auto-memory index (MEMORY.md)',
      status: fs.existsSync(memoryIndex) ? 'start' : 'absent',
      chars: Math.min(sizeOf(memoryIndex), 25_000),
      note: 'its first 200 lines or 25 KB load on every session; the memories themselves as needed',
    })
  }

  let truncated = false

  if (cwd && cwdExists) {
    const ancestors = ancestorsOf(cwd)

    // Whether any CLAUDE.md-family file is in reach decides whether AGENTS.md is read at all.
    // `~/.claude/CLAUDE.md` is the user's file, not a project's, and does not count.
    const notUsers = (file: string) =>
      file !== userFile && file !== path.join(os.homedir(), '.claude', 'CLAUDE.md')
    const claudeAbove = ancestors.flatMap(claudeFilesIn).filter(notUsers)
    const claudeHere = claudeFilesIn(cwd)
    const hasClaude = claudeAbove.length + claudeHere.length > 0
    const agentsLoad =
      settings.agentsMode === 'claude-md-and-agents-md' ||
      (settings.agentsMode === 'claude-md-or-agents-md' && !hasClaude)
    const agentsNote = agentsLoad
      ? settings.agentsMode === 'claude-md-and-agents-md'
        ? 'read alongside CLAUDE.md, as the "Project instructions" setting asks'
        : 'read because no CLAUDE.md is in reach'
      : settings.agentsMode === 'claude-md-or-agents-md'
        ? 'not read: a CLAUDE.md is in reach, and AGENTS.md only stands in for a missing one'
        : 'not read: the "Project instructions" setting leaves AGENTS.md out'

    const addAgents = (file: string, when: 'start' | 'on-demand') => {
      if (agentsLoad) addFile(file, 'agents', when, agentsNote)
      else
        add({
          kind: 'agents',
          path: file,
          label: relative(file),
          status: 'skipped',
          chars: sizeOf(file),
          note: agentsNote,
        })
    }

    // The folders above, broadest first: their files are concatenated ahead of the project's.
    for (const dir of ancestors) {
      for (const file of claudeFilesIn(dir)) {
        // The user's own file can sit in this list when a project lives under the home folder.
        if (!notUsers(file)) continue
        addFile(file, 'ancestor', 'start', 'from a folder above this project')
      }
      for (const file of agentsFilesIn(dir)) addAgents(file, 'start')
    }

    const projectFile = path.join(cwd, 'CLAUDE.md')
    for (const [candidate, kind, note] of [
      [projectFile, 'project', 'the repository’s own instructions'],
      [path.join(cwd, '.claude', 'CLAUDE.md'), 'project', null],
      [path.join(cwd, 'CLAUDE.local.md'), 'local', 'yours, not committed'],
    ] as const) {
      if (isFile(candidate)) addFile(candidate, kind, 'start', note)
      // Optional locations only earn a row once they exist — an absent one is not a finding.
      // A missing project CLAUDE.md is one, unless an AGENTS.md is standing in for it.
      else if (candidate === projectFile && !(agentsLoad && agentsFilesIn(cwd).length > 0))
        add({ kind, path: candidate, label: relative(candidate), status: 'absent', chars: 0, note })
    }
    for (const file of agentsFilesIn(cwd)) addAgents(file, 'start')

    addRules(path.join(cwd, '.claude', 'rules'), 'rule')

    const nested = walkForNested(cwd)
    truncated = nested.truncated
    for (const file of nested.found) {
      if (path.basename(file) !== 'AGENTS.md') {
        addFile(file, 'nested', 'on-demand', null)
        continue
      }
      // A subfolder's AGENTS.md is read only when that subfolder has no CLAUDE.md of its own.
      if (claudeFilesIn(path.dirname(file)).length === 0) addAgents(file, 'on-demand')
      else
        add({
          kind: 'agents',
          path: file,
          label: relative(file),
          status: 'skipped',
          chars: sizeOf(file),
          note: 'not read: a CLAUDE.md sits beside it',
        })
    }
  }

  // `@imports`, followed from every file that loads, up to four hops away.
  const queue = sources
    .filter(
      (source) =>
        (source.status === 'start' || source.status === 'on-demand') && isFile(source.path),
    )
    .map((source) => ({ file: source.path, status: source.status, hops: 0 }))
  while (queue.length > 0) {
    const { file, status, hops } = queue.shift()!
    if (hops >= MAX_IMPORT_HOPS) continue
    for (const target of importsIn(file)) {
      if (listed.has(target)) continue
      const exists = isFile(target)
      const size = exists ? sizeOf(target) : 0
      add({
        kind: 'import',
        path: target,
        label: `${relative(file)} → ${relative(target)}`,
        status: !exists ? 'absent' : size === 0 ? 'empty' : status,
        chars: size,
        note: hops === 0 ? 'pulled in by an @import' : 'pulled in by an @import, inside an import',
      })
      if (exists) queue.push({ file: target, status, hops: hops + 1 })
    }
  }

  return { sources, truncated, cwdExists, agentsMode: settings.agentsMode }
}
