/**
 * A session as the page and the terminal are handed it: how it is listed, and its context window —
 * what the API measured, request after request, and what the transcript shows it to be holding.
 * Part of the shared contract, kept apart from `types.ts` because it is one subject of its own.
 */

export type SessionSummary = {
  id: string
  startedAt: string | null
  lastActive: string | null
  bytes: number
  gitBranch: string | null
  cliVersion: string | null
  /** The first thing typed, so a session is recognisable without opening it. */
  firstPrompt: string | null
  title: string | null
  /** What started it, when its first prompt says: a Claude project's coordinator, a schedule. */
  origin: SessionOrigin | null
  /** The client it ran in, as the transcript names it: `cli`, `claude-desktop`, `claude-vscode`… */
  entrypoint: string | null
  /** Sub-agent transcripts beside it: context windows of their own, absent from its figures. */
  subagents: number
  /** Its window as the API measured it. Null where a list did not ask, or nothing was measured. */
  window: WindowSummary | null
}

export type SessionOrigin = 'coordinator' | 'scheduled'

/**
 * A session's context window in a few figures, each one measured by the API and written to the
 * transcript with the reply: what was sent, counted in real tokens, cache included.
 */
export type WindowSummary = {
  /** Requests measured, sub-agents and advisor calls left out. */
  requests: number
  /** The window at the last request. */
  now: number
  /** The largest it ever was. */
  peak: number
  /** At the first request: the whole starting stack and the first prompt, before any reply. */
  start: number
  compactions: number
  /** The model that served the last request. */
  model: string | null
}

/** One request, as the API measured it. */
export type WindowPoint = {
  /** Its rank among the session's requests, from 1. */
  n: number
  at: string | null
  /** Everything it was sent: fresh input, and what was written to and read from the cache. */
  tokens: number
}

/** A compaction, placed on the curve by the requests either side of it. */
export type WindowDrop = {
  at: string | null
  /** `auto` when the context filled up, `manual` for `/compact`. */
  trigger: string | null
  /** The last request before it, and the first after: null when the session stopped there. */
  before: number | null
  after: number | null
  /** The rank of that first request after. */
  n: number | null
}

/** The window request after request. Measured, where every other figure on the page is weighed. */
export type MeasuredWindow = WindowSummary & {
  /** Of the last request, what was read back from the cache rather than sent afresh. */
  cached: number
  /** Tokens written in reply, over the whole session. */
  output: number
  /** Every model that served a request, in the order they first did. */
  models: string[]
  /** The curve. Thinned on a long session, keeping each stretch's highest point and every drop. */
  points: WindowPoint[]
  drops: WindowDrop[]
}

export type WindowPart = 'stack' | 'summary' | 'prompts' | 'replies' | 'calls' | 'results'

/**
 * What the window holds now, part by part. Weighed in characters like the layers, because the API
 * measures the whole and never the parts: these rank against each other and do not add up to it.
 */
export type WindowHolds = {
  parts: { kind: WindowPart; chars: number; count: number }[]
  /** Images in the conversation. They weigh on the window and have no characters to count. */
  images: number
  /**
   * Thinking blocks the transcript keeps sealed: a signature in place of their text. They weigh on
   * the window too, and nothing on disk says how much.
   */
  sealed: number
  /** Tool results by tool, heaviest first. */
  tools: { name: string; count: number; chars: number }[]
  /** The single results that weigh most, with what was asked for. */
  heaviest: { name: string; detail: string | null; chars: number; at: string | null }[]
}
