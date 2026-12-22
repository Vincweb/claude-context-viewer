import type { MeasuredWindow, SessionSummary, WindowHolds } from './session'

export type * from './session'

/** One Claude Code folder the picker can offer. */
export type HomeCandidate = {
  path: string
  /** `~/…` when it sits under the home directory. */
  label: string
  isDefault: boolean
  /**
   * `cowork` for the folder the Claude desktop app gives each Cowork session of its own, kept
   * under the app's data folder rather than in `~/.claude`.
   */
  kind: 'cli' | 'cowork'
  projects: number
  memoryFolders: number
  lastActive: string | null
}

export type HomesPayload = {
  default: string
  candidates: HomeCandidate[]
  version: string
}

/** One `<home>/projects/<slug>` folder. */
export type ProjectSummary = {
  slug: string
  /** The working directory the sessions ran in, read from a transcript — the slug is ambiguous. */
  cwd: string | null
  /** Whether that directory is still on disk. False for a checkout or worktree since removed. */
  cwdExists: boolean
  /** The directory was not read from a transcript but found on disk from the folder name. */
  cwdInferred: boolean
  label: string
  sessions: number
  /** ISO date of the newest transcript. */
  lastActive: string | null
  bytes: number
  /** How many `.md` files sit in this folder's own `memory/`, when it has one. */
  memoryFiles: number
  isWorktree: boolean
  /**
   * The project folder whose auto-memory these sessions load, when it is not this one — which is
   * how a worktree names the checkout it was made from. Null for a folder that owns its memory.
   */
  parent: string | null
  /** A throwaway directory under the system temp folder — a headless run, not a repository. */
  isTransient: boolean
  /** What its newest session held at its first request, as the API measured it: the stack. */
  start: number | null
}

/** What removing a worktree would lose, as git sees it. Null where git could not say. */
export type WorktreeGit = {
  branch: string | null
  detached: boolean
  /** Tracked files with changes, staged or not. */
  changed: number | null
  untracked: number | null
  /** Commits reachable from HEAD that are on no remote branch. */
  unpushed: number | null
  lastCommit: string | null
  /** Nothing changed, nothing untracked, nothing unpushed — and git answered all three. */
  safe: boolean
}

/**
 * Something in a Claude folder that is probably no longer needed.
 * - `empty`: no session and no memory.
 * - `worktree-gone`: a worktree removed from disk; only its transcripts are left, its memory
 *   lives with the checkout.
 * - `folder-gone`: a directory that is gone, with no other project to take its memory.
 * - `moved`: a directory that is gone, whose memory belongs with `target`, the same repository
 *   at its new path.
 * - `duplicate-memory`: this folder's memories are mostly copies of `target`'s, which is newer.
 * - `stale-worktree`: a worktree still on disk, untouched for weeks, that git says is safe.
 */
export type CleanupFinding = {
  kind: 'empty' | 'worktree-gone' | 'folder-gone' | 'moved' | 'duplicate-memory' | 'stale-worktree'
  slug: string
  cwd: string | null
  label: string
  sessions: number
  memoryFiles: number
  bytes: number
  lastActive: string | null
  target: { slug: string; cwd: string | null } | null
  /** For `duplicate-memory`: the memory names both folders hold. */
  shared: string[]
}

/** A project whose memory has problems the memory tab lists and offers to fix. */
export type CleanupMemory = {
  slug: string
  cwd: string | null
  label: string
  memoryFiles: number
  issues: Partial<Record<MemoryIssue['kind'], number>>
  total: number
}

/** A `MEMORY.md` at or near the cap on what a session is given of it. */
export type IndexNearCap = { slug: string; label: string; lines: number; cut: boolean }

export type CleanupPayload = {
  home: string
  findings: CleanupFinding[]
  memory: CleanupMemory[]
  nearCap: IndexNearCap[]
}

/** One skill, sub-agent, command, output style or sub-agent memory folder on offer. */
export type InventoryItem = {
  kind: 'skill' | 'agent' | 'command' | 'style' | 'agent-memory'
  scope: 'user' | 'project' | 'plugin'
  /** The plugin it comes with, `name@marketplace`. */
  plugin: string | null
  name: string
  description: string | null
  descriptionChars: number
  path: string
}

export type InventoryPayload = {
  cwd: string | null
  items: InventoryItem[]
}

export type ProjectsPayload = {
  home: string
  version: string
  projects: ProjectSummary[]
}

/**
 * Something that does not add up in a memory folder: a link or an index entry that leads nowhere,
 * or a file whose frontmatter is shaped in a way that stops it being recalled or linked to.
 */
export type MemoryIssue = {
  kind:
    | 'broken-link'
    | 'orphan'
    | 'dead-index'
    | 'no-frontmatter'
    | 'no-name'
    | 'name-not-slug'
    | 'name-off-filename'
    | 'no-description'
    | 'type-at-root'
    | 'no-type'
    | 'unknown-type'
    | 'index-cut'
  file: string
  detail: string
}

/**
 * The session that last wrote a memory, which Claude Code records in its frontmatter
 * (`metadata.originSessionId`). Found again among the project folders when it is still on disk —
 * often in a worktree's folder rather than the one owning the memory.
 */
export type MemoryOrigin = {
  sessionId: string
  /** `metadata.modified`, when the memory carries it. */
  modified: string | null
  /** The project folder holding that session's transcript; null once it is gone. */
  slug: string | null
  cwd: string | null
  cwdExists: boolean
  isWorktree: boolean
  title: string | null
}

export type MemoryFile = {
  file: string
  name: string | null
  description: string | null
  kind: string | null
  chars: number
  links: string[]
  body: string
  origin: MemoryOrigin | null
}

export type MemoryReport = {
  /** Null when this project has no memory folder of its own — a worktree, typically. */
  root: string | null
  /** Set when the sessions load their memory from another project's folder. */
  sharedWith: string | null
  index: {
    chars: number
    entries: number
    content: string
    /** The whole file, in lines and in bytes — the two units the load cap is counted in. */
    lines: number
    bytes: number
    /** What a session is actually given: the first 200 lines or 25 KB, whichever comes first. */
    loadedLines: number
    loadedChars: number
    /** Which cap cut the file short, or null when it is loaded whole. */
    cutBy: 'lines' | 'bytes' | null
  } | null
  files: MemoryFile[]
  issues: MemoryIssue[]
  chars: number
}

export type ProjectPayload = {
  project: ProjectSummary
  sessions: SessionSummary[]
  memory: MemoryReport
}

export type LayerBlock = {
  title: string
  chars: number
  text: string
  /**
   * What makes this block the same block on a later injection — a file path, typically. Two
   * records can name one file differently (`packages/db/CLAUDE.md` and `CLAUDE.md`), so folding
   * on the title alone would count that file twice.
   */
  key: string
  /** What it is weighed with, when a layer is easier to read in groups: a tool's MCP server. */
  group?: string
}

/** Which part of the prompt a layer belongs to, so the page can group them. */
export type LayerGroup = 'system' | 'instructions' | 'capabilities' | 'session' | 'runtime'

export type Layer = {
  type: string
  label: string
  group: LayerGroup
  chars: number
  /** A rough count: characters over four. The page says so. */
  tokens: number
  /** How many times this layer was injected — per turn for some of them. */
  occurrences: number
  blocks: LayerBlock[]
}

/**
 * One compaction: the conversation summarised, and the context started over from that summary with
 * the whole stack injected again.
 */
export type Compaction = {
  at: string | null
  /** `auto` when the context filled up, `manual` for `/compact`. */
  trigger: string | null
  /** Measured by the API rather than estimated: the context just before, and just after. */
  preTokens: number | null
  postTokens: number | null
}

/** A set of layers, folded, with their sum. */
export type LayerFold = {
  layers: Layer[]
  chars: number
  tokens: number
}

/**
 * What went over the wire, from the `api-request-shape` and `api-request` records recent Claude
 * Code versions write: the exact system blocks and tool list of each distinct request shape, and
 * how many requests used it. Null for a session from a version that writes neither.
 */
export type ApiRequests = {
  requests: number
  shapes: {
    hash: string
    firstAt: string | null
    requests: number
    systemChars: number
    tools: number
  }[]
  /** The shape the last request used, in full. */
  latest: {
    hash: string
    system: { text: string; chars: number }[]
    tools: { name: string; chars: number }[]
  } | null
  last: {
    model: string | null
    effort: string | null
    maxTokens: number | null
    at: string | null
  } | null
}

export type SessionPayload = {
  slug: string
  session: SessionSummary
  cwd: string | null
  isWorktree: boolean
  memoryRoot: string | null
  /** Everything the session loaded, from its first record to its last. */
  layers: Layer[]
  chars: number
  tokens: number
  compactions: Compaction[]
  /**
   * What is in context now: the layers since the last compaction, plus the few records it kept.
   * Null for a session never compacted, where it would be the same as the whole.
   */
  current: LayerFold | null
  /** Messages are counted but not shown: this page is about what is injected, not what was said. */
  messages: { user: number; assistant: number }
  api: ApiRequests | null
  /** Null for a session that never got a reply, or from a version that recorded no usage. */
  window: MeasuredWindow | null
  holds: WindowHolds
}

/** One file that can put instructions into a session. */
export type InstructionSource = {
  kind:
    | 'user'
    | 'user-rule'
    | 'managed'
    | 'ancestor'
    | 'project'
    | 'local'
    | 'agents'
    | 'rule'
    | 'nested'
    | 'import'
    | 'memory-index'
  path: string
  /** Relative to the project when that reads better than the absolute path. */
  label: string
  /**
   * `start` loads with the session, `on-demand` the first time Claude touches that subtree,
   * `empty` exists but has nothing to inject, `absent` is not on disk at all, `skipped` is on
   * disk but a setting or a rule keeps it out.
   */
  status: 'start' | 'on-demand' | 'empty' | 'absent' | 'skipped'
  chars: number
  /** How many of this project's transcripts actually carried it. */
  seenInSessions: number
  note: string | null
  /** A rule's `paths:` globs: it loads when Claude touches a matching file. */
  patterns: string[] | null
  /** The file itself, so a row can be opened; null when there is nothing on disk to show. */
  content: string | null
}

export type InstructionsPayload = {
  cwd: string | null
  cwdExists: boolean
  sessions: number
  /** Transcripts that recorded an instruction stack at all — the only fair denominator. */
  recorded: number
  sources: InstructionSource[]
  /** The "Project instructions" setting, which decides whether AGENTS.md is read. */
  agentsMode: 'claude-md-or-agents-md' | 'claude-md-and-agents-md' | 'claude-md' | 'managed-only'
  /** True when the walk hit its file cap and stopped looking. */
  truncated: boolean
}

/**
 * What a link inside a rendered document points at. A link in a CLAUDE.md is a path on disk, not
 * a URL, so following one means reading that path — and reporting what it turned out to be.
 */
export type LinkedFile =
  | { path: string; kind: 'file'; text: string }
  | { path: string; kind: 'directory'; entries: { name: string; isDirectory: boolean }[] }
  | { path: string; kind: 'missing' | 'binary' | 'too-large' | 'unreadable' }

/** What kind of thing a file in a project folder is, when it is neither transcript nor memory. */
export type ExtraKind =
  'subagent' | 'tool-result' | 'workflow' | 'artifact' | 'hook' | 'released' | 'index' | 'other'

export type ExtraFile = {
  kind: ExtraKind
  /** Relative to the project folder. */
  path: string
  bytes: number
  /** The session whose subdirectory holds it, when it sits in one. */
  session: string | null
  /** A sub-agent's type, from the meta file beside its transcript. */
  label: string | null
  /** What that sub-agent was asked to do. */
  detail: string | null
}

export type ExtrasPayload = {
  files: ExtraFile[]
  bytes: number
  /** True when the walk hit its file cap and stopped looking. */
  truncated: boolean
}
