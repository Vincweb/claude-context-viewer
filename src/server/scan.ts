import fs from 'fs'
import path from 'path'
import type {
  Compaction,
  LayerFold,
  ApiRequests,
  MemoryOrigin,
  MemoryReport,
  ProjectSummary,
  SessionPayload,
  SessionSummary,
} from '../shared/types'
import { readInstructionSources } from './instructions'
import { foldLayers } from './layers'
import { readMemory } from './memory'
import {
  isTranscript,
  listSlugs,
  findSlugDir,
  looksLikeWorktree,
  looksTransient,
  projectsHome,
  resolveProject,
  resolveTranscript,
  sessionIdOf,
} from './paths'
import { HoldsReader } from './holds'
import { cleanPrompt, isTitleRecord, recordedTitle, type PromptOrigin } from './titles'
import { readWindowStart, readWindowSummary, WindowReader } from './window'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const asString = (value: unknown) => (typeof value === 'string' ? value : null)

const asNumber = (value: unknown) => (typeof value === 'number' ? value : null)

const asStrings = (value: unknown) =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : null

/** A message's text, whether it was written as one string or as a list of parts. */
const textOf = (content: unknown) => {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return null
  const parts = content.filter(isRecord).map((part) => asString(part.text))
  return parts.some((part) => part !== null)
    ? parts.filter((part) => part !== null).join('\n')
    : null
}

const parseLine = (line: string) => {
  if (!line.trim()) return null
  try {
    const parsed: unknown = JSON.parse(line)
    return isRecord(parsed) ? parsed : null
  } catch {
    // A transcript being written to can end mid-line, and old sessions carry records this
    // version has never seen. Neither is a reason to fail the whole file.
    return null
  }
}

/** Enough of a transcript to describe it in a list, without reading a file that may be huge. */
const HEAD_BYTES = 256 * 1024

/**
 * How far to keep looking for the memory a session loads. Its record comes after the opening
 * prompt, the skill listing and the first tool results, which in a large repository already fill
 * more than the head: past it, a worktree would lose the only record of its checkout.
 */
const MEMORY_SCAN_BYTES = 4 * 1024 * 1024

/** A memory path as it appears in a tool call: `…/projects/<slug>/memory/MEMORY.md` or a file. */
const MEMORY_PATH = /(\/[^"\s\\]*\/projects\/-[^/"\s\\]+\/memory\/)[^"\s\\]*/

const readHead = (file: string, limit = HEAD_BYTES) => {
  const handle = fs.openSync(file, 'r')
  try {
    const size = fs.fstatSync(handle).size
    const buffer = Buffer.alloc(Math.min(size, limit))
    fs.readSync(handle, buffer, 0, buffer.length, 0)
    return buffer.toString('utf8')
  } finally {
    fs.closeSync(handle)
  }
}

/**
 * Enough of the end of a file to hold a whole record. A single record can be a large tool result,
 * so this is generous; it is still a fraction of a transcript that runs to megabytes.
 */
const TAIL_BYTES = 64 * 1024

const readTail = (file: string) => {
  const handle = fs.openSync(file, 'r')
  try {
    const size = fs.fstatSync(handle).size
    const length = Math.min(size, TAIL_BYTES)
    const buffer = Buffer.alloc(length)
    fs.readSync(handle, buffer, 0, length, size - length)
    return { text: buffer.toString('utf8'), fromStart: length === size }
  } finally {
    fs.closeSync(handle)
  }
}

/** The record types that carry a title, as they are spelled on a transcript line. */
const TITLE_MARKS = ['"custom-title"', '"ai-title"', '"agent-name"']

const titleRecords = (lines: string[]) =>
  lines
    .filter((line) => TITLE_MARKS.some((mark) => line.includes(mark)))
    .map(parseLine)
    .filter((record) => record !== null)

/**
 * What the end of a transcript says: when the session last recorded something, and what it is
 * called.
 *
 * The date is taken from the transcript rather than from the file, because the two disagree: a
 * file gets touched by a session that is resumed and writes nothing, and by anything that copies
 * it, so its date can sit days after the last thing anyone said. The last record that carries a
 * timestamp is what the session itself claims. The file's date remains the fallback, for a
 * transcript whose tail holds no timestamp at all.
 *
 * The title is here too, and nowhere near the start: the client writes it again as the session
 * goes on, so the latest one is always within reach of the end.
 */
const endOf = (file: string, mtime: Date) => {
  let tail: { text: string; fromStart: boolean }
  try {
    tail = readTail(file)
  } catch {
    return { lastActive: mtime.toISOString(), title: null }
  }
  const lines = tail.text.split('\n')
  // Unless the read caught the whole file it began mid-record, and that fragment cannot parse.
  if (!tail.fromStart) lines.shift()
  const title = recordedTitle(titleRecords(lines))
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const record = parseLine(lines[index] ?? '')
    const stamp = record ? asString(record.timestamp) : null
    if (stamp && !Number.isNaN(Date.parse(stamp))) return { lastActive: stamp, title }
  }
  return { lastActive: mtime.toISOString(), title }
}

const firstPromptOf = (record: Record<string, unknown>) => {
  if (record.type === 'queue-operation') return asString(record.content)
  if (record.type !== 'user') return null
  const message = record.message
  if (!isRecord(message)) return null
  const content = message.content
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return null
  for (const part of content) {
    if (isRecord(part) && part.type === 'text') return asString(part.text)
  }
  return null
}

/** The `AutoMem` file named by an `instructions` attachment, if this record is one. */
const autoMemOf = (record: Record<string, unknown>) => {
  if (record.type !== 'attachment' || !isRecord(record.attachment)) return null
  const attachment = record.attachment
  if (attachment.type !== 'instructions' || !Array.isArray(attachment.files)) return null
  for (const entry of attachment.files)
    if (isRecord(entry) && entry.type === 'AutoMem') return asString(entry.path)
  return null
}

/**
 * What a session is, read from its first records. The folder name cannot be decoded back into a
 * path — the encoding replaces every separator with a dash, and a dash in a directory name is
 * indistinguishable from one — so the working directory is taken from the transcript instead.
 */
const peek = (file: string) => {
  const meta = {
    cwd: null as string | null,
    gitBranch: null as string | null,
    cliVersion: null as string | null,
    firstPrompt: null as string | null,
    title: null as string | null,
    startedAt: null as string | null,
    memoryIndex: null as string | null,
    origin: null as PromptOrigin | null,
    entrypoint: null as string | null,
    /** A memory folder the session merely named: a hint, not a record of what it loaded. */
    memoryNamed: null as string | null,
  }

  const head = readHead(file).split('\n')
  for (const line of head) {
    const record = parseLine(line)
    if (!record) continue
    meta.cwd ??= asString(record.cwd)
    meta.gitBranch ??= asString(record.gitBranch)
    meta.cliVersion ??= asString(record.version)
    meta.startedAt ??= asString(record.timestamp)
    // The first prompt that still says something once its envelope is off: a record holding
    // only a client's notice is passed over for the next one.
    if (meta.firstPrompt === null) {
      const typed = firstPromptOf(record)
      const clean = typed === null ? null : cleanPrompt(typed)
      meta.firstPrompt = clean?.text || null
      if (meta.firstPrompt !== null) meta.origin = clean?.origin ?? null
    }
    meta.entrypoint ??= asString(record.entrypoint)

    // The memory folder a session actually loads from — a worktree's is not its own.
    meta.memoryIndex ??= autoMemOf(record)
  }
  // Only a short session has its title this early; `endOf` is where a long one keeps it.
  meta.title = recordedTitle(titleRecords(head))

  // Not in the head: read on, but parse only the lines that can hold it.
  if (!meta.memoryIndex) {
    const text = readHead(file, MEMORY_SCAN_BYTES)
    for (const line of text.split('\n')) {
      if (!line.includes('"AutoMem"')) continue
      const record = parseLine(line)
      meta.memoryIndex = record ? autoMemOf(record) : null
      if (meta.memoryIndex) break
    }
    // A session whose memory was empty when it started gets no `AutoMem` entry, but the folder
    // still turns up wherever the session read or wrote a memory. Only a hint: any session can
    // name another project's memory, so it is trusted for worktrees alone.
    const named = MEMORY_PATH.exec(text)?.[1]
    if (named) meta.memoryNamed = `${named}MEMORY.md`
  }

  return meta
}

const transcriptsIn = (dir: string) =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && isTranscript(entry.name))
    .map((entry) => {
      const file = path.join(dir, entry.name)
      const stat = fs.statSync(file)
      return { file, id: sessionIdOf(entry.name), bytes: stat.size, ...endOf(file, stat.mtime) }
    })
    .sort((a, b) => Date.parse(b.lastActive) - Date.parse(a.lastActive))

/**
 * The memories in a folder, which is not every `.md` in it: `MEMORY.md` is the index over them,
 * and counting it here would put this column one ahead of the project's own memory tab.
 */
const countMemoryFiles = (dir: string) => {
  const memory = path.join(dir, 'memory')
  if (!fs.existsSync(memory)) return 0
  return fs
    .readdirSync(memory)
    .filter((name) => name.endsWith('.md') && name.toUpperCase() !== 'MEMORY.MD').length
}

/**
 * Every project folder, described from its directory listing plus the head of its newest
 * transcript. Nothing here parses a whole session: the list is the first thing the page asks for,
 * and there can be dozens of folders holding tens of megabytes between them.
 */
export const scanProjects = (home: string): ProjectSummary[] =>
  listSlugs(home)
    .map((slug) => {
      const dir = path.join(projectsHome(home), slug)
      const transcripts = transcriptsIn(dir)
      const newest = transcripts[0]
      const meta = newest ? peek(newest.file) : null
      // A folder with no transcript (one holding only memory) has no record of its directory;
      // the disk is searched for one that encodes to its name instead.
      const inferred = meta?.cwd ? null : findSlugDir(slug)
      const cwd = meta?.cwd ?? inferred
      // `<home>/projects/<slug>/memory/MEMORY.md`, so two levels up is the folder that owns it.
      // A worktree is given the memory of its checkout, and this is the only record of which.
      const isWorktree = looksLikeWorktree(cwd ?? slug)
      const memoryIndex = meta?.memoryIndex ?? (isWorktree ? meta?.memoryNamed : null)
      const owner = memoryIndex ? path.basename(path.dirname(path.dirname(memoryIndex))) : null
      return {
        slug,
        cwd,
        cwdExists: !!cwd && fs.existsSync(cwd),
        cwdInferred: !!inferred,
        label: cwd ? path.basename(cwd) : slug,
        sessions: transcripts.length,
        lastActive: newest ? newest.lastActive : null,
        bytes: transcripts.reduce((total, one) => total + one.bytes, 0),
        memoryFiles: countMemoryFiles(dir),
        isWorktree,
        parent: owner && owner !== slug ? owner : null,
        isTransient: looksTransient(cwd ?? slug.replace(/-/g, '/')),
        start: newest ? readWindowStart(newest.file) : null,
      }
    })
    .sort((a, b) => (b.lastActive ?? '').localeCompare(a.lastActive ?? ''))

/**
 * How many sub-agents a session spawned: their transcripts sit in a folder named after it. Each
 * ran a context window of its own, of which only the final report came back to the session.
 */
const countSubagents = (dir: string, id: string) => {
  try {
    return fs
      .readdirSync(path.join(dir, id, 'subagents'))
      .filter((name) => name.startsWith('agent-') && isTranscript(name)).length
  } catch {
    return 0
  }
}

/**
 * The sessions of a project, newest first. `measured` adds each one's window as the API measured
 * it, which means finding the usage in every transcript: worth it for a list of sessions, not for
 * picking the newest.
 */
export const readSessions = (
  home: string,
  slug: string,
  measured = false,
): SessionSummary[] | null => {
  const dir = resolveProject(home, slug)
  if (!dir) return null
  return transcriptsIn(dir).map(({ file, id, bytes, lastActive, title }) => {
    const meta = peek(file)
    return {
      id,
      startedAt: meta.startedAt,
      lastActive,
      bytes,
      gitBranch: meta.gitBranch,
      cliVersion: meta.cliVersion,
      firstPrompt: meta.firstPrompt,
      title: title ?? meta.title,
      origin: meta.origin,
      entrypoint: meta.entrypoint,
      subagents: countSubagents(dir, id),
      window: measured ? readWindowSummary(file) : null,
    }
  })
}

/**
 * A project's memory. A worktree has no `memory/` of its own: its sessions load the one belonging
 * to the checkout they were made from, and the transcript is the only place that says which — so
 * the folder is taken from the `AutoMem` entry a session was given, and only guessed at from the
 * slug when there is no session to ask.
 */
export const readProjectMemory = (home: string, slug: string) => {
  const report = readOwnMemory(home, slug)
  return report ? withOrigins(home, report) : null
}

/**
 * Finds the session each memory names as its writer. It is looked for in every project folder,
 * because a memory owned by a checkout is as often written from one of its worktrees.
 */
const withOrigins = (home: string, report: MemoryReport): MemoryReport => {
  const slugs = listSlugs(home)
  const found = new Map<string, MemoryOrigin | null>()
  const locate = (origin: MemoryOrigin): MemoryOrigin => {
    if (!SESSION_FILE_ID.test(origin.sessionId)) return origin
    if (!found.has(origin.sessionId)) {
      const slug = slugs.find((one) =>
        fs.existsSync(path.join(projectsHome(home), one, `${origin.sessionId}.jsonl`)),
      )
      if (!slug) found.set(origin.sessionId, null)
      else {
        const file = path.join(projectsHome(home), slug, `${origin.sessionId}.jsonl`)
        const meta = peek(file)
        const end = endOf(file, fs.statSync(file).mtime)
        const cwd = meta.cwd
        found.set(origin.sessionId, {
          ...origin,
          slug,
          cwd,
          cwdExists: !!cwd && fs.existsSync(cwd),
          isWorktree: looksLikeWorktree(cwd ?? slug),
          title: end.title ?? meta.title ?? meta.firstPrompt,
        })
      }
    }
    const hit = found.get(origin.sessionId)
    return hit ? { ...hit, modified: origin.modified } : origin
  }
  return {
    ...report,
    files: report.files.map((file) =>
      file.origin ? { ...file, origin: locate(file.origin) } : file,
    ),
  }
}

/** A session id as it can appear in a file name; anything else is not looked up. */
const SESSION_FILE_ID = /^[0-9a-fA-F-]{8,64}$/

const readOwnMemory = (home: string, slug: string) => {
  const dir = resolveProject(home, slug)
  if (!dir) return null

  const own = path.join(dir, 'memory')
  // The folder the newest session was actually given wins over the one sitting here: a
  // worktree has none of its own, and `autoMemoryDirectory` or `CLAUDE_CODE_PROJECT_DIR_NAME`
  // can point a project somewhere else while an old `memory/` lingers.
  const newest = transcriptsIn(dir)[0]
  const indexPath = newest ? peek(newest.file).memoryIndex : null
  const root = indexPath ? path.dirname(indexPath) : null
  if (root && root !== own && fs.existsSync(root))
    return readMemory(root, path.basename(path.dirname(root)))
  if (fs.existsSync(own)) return readMemory(own)
  return readMemory(root)
}

/**
 * Which instruction files this project's transcripts actually carried, and in how many sessions.
 *
 * A nested CLAUDE.md is injected the first time Claude touches a file under it, which can be
 * anywhere in a session — so unlike the session list, this reads whole transcripts. Only the lines
 * that mention one of the two attachment types are parsed, which keeps a 20 MB transcript cheap.
 */
const collectSeenPaths = (dir: string) => {
  const counts = new Map<string, number>()
  /**
   * Not every transcript records the instruction stack: a short SDK run, or a session from a CLI
   * old enough not to have written attachments, carries none. Those cannot say anything about
   * which CLAUDE.md loaded, so they must not sit in the denominator — "seen in 3 of 13" would
   * read as Claude having skipped the file ten times.
   */
  let recorded = 0

  for (const { file } of transcriptsIn(dir)) {
    const inThisSession = new Set<string>()
    let raw: string
    try {
      raw = fs.readFileSync(file, 'utf8')
    } catch {
      continue
    }
    for (const line of raw.split('\n')) {
      if (!line.includes('"instructions"') && !line.includes('"nested_memory"')) continue
      const record = parseLine(line)
      if (!record || record.type !== 'attachment' || !isRecord(record.attachment)) continue
      const attachment = record.attachment
      if (attachment.type === 'instructions' && Array.isArray(attachment.files)) {
        for (const entry of attachment.files) {
          if (isRecord(entry)) {
            const where = asString(entry.path)
            if (where) inThisSession.add(where)
          }
        }
      }
      if (attachment.type === 'nested_memory') {
        const where = asString(attachment.path)
        if (where) inThisSession.add(where)
      }
    }
    if (inThisSession.size > 0) recorded += 1
    for (const where of inThisSession) counts.set(where, (counts.get(where) ?? 0) + 1)
  }

  return { counts, recorded }
}

export const readInstructions = (home: string, slug: string) => {
  const dir = resolveProject(home, slug)
  if (!dir) return null

  const transcripts = transcriptsIn(dir)
  const newest = transcripts[0]
  const meta = newest ? peek(newest.file) : null
  const { counts, recorded } = collectSeenPaths(dir)
  const { sources, truncated, cwdExists, agentsMode } = readInstructionSources({
    home,
    cwd: meta?.cwd ?? null,
    memoryIndex: meta?.memoryIndex ?? null,
    seen: counts,
  })

  return {
    cwd: meta?.cwd ?? null,
    cwdExists,
    sessions: transcripts.length,
    recorded,
    sources,
    agentsMode,
    truncated,
  }
}

/**
 * The directory this project's sessions ran in. Read from the newest transcript — the slug encodes
 * the path but turns every separator into a dash, which cannot be undone.
 */
export const projectCwd = (home: string, slug: string) => {
  const dir = resolveProject(home, slug)
  if (!dir) return null
  const newest = transcriptsIn(dir)[0]
  return newest ? peek(newest.file).cwd : null
}

const fold = (attachments: { type: string; value: Record<string, unknown> }[]): LayerFold => {
  const layers = foldLayers(attachments)
  const chars = layers.reduce((total, layer) => total + layer.chars, 0)
  return { layers, chars, tokens: Math.round(chars / 4) }
}

export const readSession = (home: string, slug: string, id: string): SessionPayload | null => {
  const file = resolveTranscript(home, slug, id)
  if (!file) return null

  const attachments: { type: string; value: Record<string, unknown>; uuid: string | null }[] = []
  const messages = { user: 0, assistant: 0 }
  const meta = peek(file)
  let lastActive: string | null = null

  /**
   * A compaction replaces the conversation with a summary and injects the whole stack again, so
   * what is in context now starts at the last one. It keeps a handful of earlier records in place,
   * named by uuid — those are still in context too.
   */
  const compactions: Compaction[] = []
  const shapes = new Map<string, { firstAt: string | null; system: unknown[]; tools: unknown[] }>()
  let requests = 0
  const perShape = new Map<string, number>()
  let lastHash: string | null = null
  let last: ApiRequests['last'] = null
  let since = 0
  let kept = new Set<string>()
  const titles: Record<string, unknown>[] = []
  const measured = new WindowReader()
  const conversation = new HoldsReader()

  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const record = parseLine(line)
    if (!record) continue
    lastActive = asString(record.timestamp) ?? lastActive
    const uuid = asString(record.uuid)

    if (record.type === 'user') messages.user += 1
    if (record.type === 'assistant') messages.assistant += 1
    if (isTitleRecord(record)) titles.push(record)
    measured.feed(record)
    conversation.feed(record)

    if (record.type === 'attachment' && isRecord(record.attachment)) {
      const type = asString(record.attachment.type)
      if (type) attachments.push({ type, value: record.attachment, uuid })
    }

    // Hooks can add context of their own, and it is injected the same way the rest is.
    if (record.type === 'system' && typeof record.hookAdditionalContext === 'string') {
      attachments.push({
        type: 'hook_context',
        value: { type: 'hook_context', text: record.hookAdditionalContext },
        uuid,
      })
    }

    // The request as sent: its shape once per distinct system prompt and tool list, then one
    // small record per request naming the shape it used.
    if (record.type === 'api-request-shape' && isRecord(record.shape)) {
      const hash = asString(record.shapeHash)
      if (hash && !shapes.has(hash))
        shapes.set(hash, {
          firstAt: asString(record.timestamp),
          system: Array.isArray(record.shape.system) ? record.shape.system : [],
          tools: Array.isArray(record.shape.tools) ? record.shape.tools : [],
        })
    }
    if (record.type === 'api-request') {
      requests += 1
      const hash = asString(record.shapeHash)
      // Counted by hash: the shape record may come after the first request that used it.
      if (hash) perShape.set(hash, (perShape.get(hash) ?? 0) + 1)
      lastHash = hash ?? lastHash
      const params = isRecord(record.params) ? record.params : {}
      const output = isRecord(params.output_config) ? params.output_config : {}
      last = {
        model: asString(params.model),
        effort: asString(output.effort),
        maxTokens: asNumber(params.max_tokens),
        at: asString(record.timestamp),
      }
    }

    if (record.type === 'system' && record.subtype === 'compact_boundary') {
      const metadata = isRecord(record.compactMetadata) ? record.compactMetadata : {}
      compactions.push({
        at: asString(record.timestamp),
        trigger: asString(metadata.trigger),
        preTokens: asNumber(metadata.preTokens),
        postTokens: asNumber(metadata.postTokens),
      })
      const preserved = isRecord(metadata.preservedMessages) ? metadata.preservedMessages : {}
      kept = new Set(asStrings(preserved.allUuids) ?? asStrings(preserved.uuids) ?? [])
      since = attachments.length
      conversation.compact(kept)
    }

    // Nobody typed it, and it stands in for everything said before: injected, like the rest.
    if (record.type === 'user' && record.isCompactSummary === true && isRecord(record.message)) {
      const text = textOf(record.message.content)
      if (text !== null) {
        const value = { type: 'compact_summary', text, timestamp: record.timestamp, uuid }
        attachments.push({ type: 'compact_summary', value, uuid })
      }
    }
  }

  const blockText = (block: unknown) => (isRecord(block) ? (asString(block.text) ?? '') : '')
  const toolSize = (tool: unknown) => JSON.stringify(tool).length
  const latestShape = lastHash ? shapes.get(lastHash) : undefined
  const api: ApiRequests | null =
    requests === 0 && shapes.size === 0
      ? null
      : {
          requests,
          shapes: [...shapes.entries()].map(([hash, shape]) => ({
            hash,
            firstAt: shape.firstAt,
            requests: perShape.get(hash) ?? 0,
            systemChars: shape.system.reduce<number>(
              (sum, block) => sum + blockText(block).length,
              0,
            ),
            tools: shape.tools.length,
          })),
          latest:
            lastHash && latestShape
              ? {
                  hash: lastHash,
                  system: latestShape.system.map((block) => {
                    const text = blockText(block)
                    return { text, chars: text.length }
                  }),
                  tools: latestShape.tools.map((tool) => ({
                    name: isRecord(tool) ? (asString(tool.name) ?? '?') : '?',
                    chars: toolSize(tool),
                  })),
                }
              : null,
          last,
        }

  const whole = fold(attachments)
  const current =
    compactions.length > 0
      ? fold([
          ...attachments.slice(0, since).filter((one) => one.uuid !== null && kept.has(one.uuid)),
          ...attachments.slice(since),
        ])
      : null
  const stat = fs.statSync(file)
  const window = measured.window()
  const inContext = current ?? whole
  const summary = inContext.layers.find((layer) => layer.type === 'compact_summary')?.chars ?? 0

  return {
    slug,
    session: {
      id,
      startedAt: meta.startedAt,
      lastActive: lastActive ?? stat.mtime.toISOString(),
      bytes: stat.size,
      gitBranch: meta.gitBranch,
      cliVersion: meta.cliVersion,
      firstPrompt: meta.firstPrompt,
      title: recordedTitle(titles) ?? meta.title,
      origin: meta.origin,
      entrypoint: meta.entrypoint,
      subagents: countSubagents(path.dirname(file), id),
      window: window && {
        requests: window.requests,
        now: window.now,
        peak: window.peak,
        start: window.start,
        compactions: window.compactions,
        model: window.model,
      },
    },
    cwd: meta.cwd,
    isWorktree: looksLikeWorktree(meta.cwd ?? slug),
    memoryRoot: meta.memoryIndex ? path.dirname(meta.memoryIndex) : null,
    ...whole,
    compactions,
    api,
    current,
    messages,
    window,
    holds: conversation.holds(inContext.chars - summary, summary),
  }
}
