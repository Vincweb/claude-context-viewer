/**
 * What to call a session. Claude Code and the Claude app write a title into the transcript once
 * they have one; until then the first thing typed has to do, and that is rarely what a person
 * typed as it stands: a session started by a Claude project opens on the envelope the coordinator's
 * note travels in, a scheduled task on its instructions, an IDE on the lines that were selected.
 */

export type PromptOrigin = 'coordinator' | 'scheduled'

/** Long enough for a title and a line of context, short enough to send for every session. */
const PROMPT_CHARS = 300

/**
 * Blocks a client puts ahead of what was typed. Each is closed by its own tag; one that is not —
 * the head of the transcript ended inside it — is left alone rather than guessed at.
 */
const LEADING = [
  'system-reminder',
  'local-command-caveat',
  'local-command-stdout',
  'ide_selection',
  'ide_opened_file',
  'browser_instruction',
  'command-message',
]

const stripLeading = (text: string) => {
  let rest = text.trimStart()
  for (;;) {
    const tag = LEADING.find((name) => rest.startsWith(`<${name}`))
    if (!tag) return rest
    const close = rest.indexOf(`</${tag}>`)
    if (close < 0) return rest
    rest = rest.slice(close + tag.length + 3).trimStart()
  }
}

/** A slash command as it was typed: `/name args`, from the tags it is recorded as. */
const slashCommand = (text: string) => {
  const name = /<command-name>([^<]*)<\/command-name>/.exec(text)?.[1]?.trim()
  if (!name) return null
  const args = /<command-args>([^<]*)<\/command-args>/.exec(text)?.[1]?.trim()
  return args ? `${name} ${args}` : name
}

/** The line a spawned session is handed its background under; it says nothing about the work. */
const BACKGROUND = /^Background \(from the session that started this one\):\s*/

const tidy = (text: string) => {
  const lines = text
    .replace(BACKGROUND, '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
  const joined = lines.join('\n')
  return joined.length > PROMPT_CHARS ? `${joined.slice(0, PROMPT_CHARS)}…` : joined
}

/**
 * A first prompt without the envelope it arrived in, and where it came from when the envelope
 * says. Empty text means the record held nothing a person would recognise, and the next prompt
 * should be tried instead.
 */
export const cleanPrompt = (raw: string): { text: string; origin: PromptOrigin | null } => {
  const text = stripLeading(raw)

  // A thread started by a Claude project: the coordinator's note is what the session is about.
  if (text.startsWith('<relay')) {
    const note = /<note>([\s\S]*?)(?:<\/note>|$)/.exec(text)?.[1]
    const origin = /^<relay\b[^>]*\bfrom="coordinator"/.test(text) ? 'coordinator' : null
    return { text: tidy(note ?? ''), origin }
  }

  // A scheduled task opens on its instructions; its name is the short way to say which.
  if (text.startsWith('<scheduled-task')) {
    const name = /^<scheduled-task\b[^>]*\bname="([^"]*)"/.exec(text)?.[1]
    return { text: tidy(name ?? ''), origin: 'scheduled' }
  }

  const command = slashCommand(text)
  if (command) return { text: tidy(command), origin: null }

  return { text: tidy(text), origin: null }
}

/**
 * The title records a transcript can carry, weakest first. A title someone set wins over the one
 * generated for them, and that over the name the session goes by among its siblings.
 */
const TITLE_FIELDS: Record<string, string> = {
  'agent-name': 'agentName',
  'ai-title': 'aiTitle',
  'custom-title': 'customTitle',
}

const TITLE_ORDER = Object.keys(TITLE_FIELDS)

/** Whether a record is one of those: worth keeping aside while a whole transcript goes by. */
export const isTitleRecord = (record: Record<string, unknown>) =>
  typeof record.type === 'string' && Object.hasOwn(TITLE_FIELDS, record.type)

/**
 * The best title among `records`, which are in file order: the strongest kind present, and the
 * latest of that kind, since a session can be renamed.
 */
export const recordedTitle = (records: Record<string, unknown>[]) => {
  let best: { rank: number; title: string } | null = null
  for (const record of records) {
    const type = typeof record.type === 'string' ? record.type : ''
    const field = TITLE_FIELDS[type]
    const value = field ? record[field] : null
    if (typeof value !== 'string' || value.trim() === '') continue
    const rank = TITLE_ORDER.indexOf(type)
    if (!best || rank >= best.rank) best = { rank, title: value.trim() }
  }
  return best?.title ?? null
}
