import { spawn, spawnSync } from 'child_process'
import fs from 'fs'
import path from 'path'
import { en } from './client/i18n/en'
import { buildFixPrompt } from './client/fixPrompt'
import { claudeLink, CLAUDE_PROMPT_LIMIT } from './shared/routes'
import type { MemoryReport, ProjectSummary, SessionPayload } from './shared/types'
import { openUrl } from './server/browser'
import { findCleanup, findMemoryIssues } from './server/cleanup'
import { readProjectsGit } from './server/git'
import { readInventory } from './server/inventory'
import { INDEX_MAX_LINES } from './server/memory'
import {
  readInstructions,
  readProjectMemory,
  readSession,
  readSessions,
  scanProjects,
} from './server/scan'

/**
 * The subcommands: the page's findings on the terminal, for a script, a hook or a quick look. Like
 * the page they only read. The prompts they print or hand to Claude Code are where changes happen,
 * in a session the person watches.
 */

export type Options = {
  home: string
  args: string[]
  json: boolean
  flags: Set<string>
  project: string | undefined
}

const out = (line = '') => process.stdout.write(`${line}\n`)
const fail = (message: string) => {
  process.stderr.write(`✗ ${message}\n`)
  return 2
}
const printJson = (value: unknown) => out(JSON.stringify(value, null, 2))
const kTokens = (chars: number) => {
  const tokens = Math.round(chars / 4)
  return tokens >= 1000 ? `${(tokens / 1000).toFixed(1)}k` : String(tokens)
}
const pad = (value: string, width: number) =>
  value.length >= width ? value : value + ' '.repeat(width - value.length)

/**
 * The project a command is about: a directory (the current one by default, or any folder inside
 * a project), a folder name under `projects/`, or a project's label when only one has it.
 */
export const findProject = (projects: ProjectSummary[], wanted: string | undefined) => {
  const target = wanted ?? process.cwd()
  const asPath = path.resolve(target)
  if (fs.existsSync(asPath)) {
    const real = fs.realpathSync(asPath)
    const owners = projects
      .filter(
        (project) =>
          project.cwd && (real === project.cwd || real.startsWith(project.cwd + path.sep)),
      )
      .sort((a, b) => (b.cwd?.length ?? 0) - (a.cwd?.length ?? 0))
    if (owners[0]) return owners[0]
  }
  if (!wanted) return null
  const bySlug = projects.find((project) => project.slug === wanted)
  if (bySlug) return bySlug
  const byLabel = projects.filter((project) => project.label === wanted)
  return byLabel.length === 1 ? byLabel[0] : null
}

const projectOrFail = (options: Options) => {
  const project = findProject(scanProjects(options.home), options.project)
  if (!project)
    fail(
      options.project
        ? `no project matches ${options.project}`
        : `no project for ${process.cwd()} — pass one, or run this inside a project`,
    )
  return project
}

/** Runs `claude` in a terminal session the person drives, with the prompt as its first message. */
const runInteractive = (prompt: string, cwd: string) => {
  const result = spawnSync('claude', [prompt], { cwd, stdio: 'inherit' })
  if (result.error) return fail(`could not start claude: ${result.error.message}`)
  return result.status ?? 0
}

/**
 * Runs `claude -p` with only the tools that read: files, search, and git's history. Nothing it is
 * asked can change the disk, whatever the prompt says; `dontAsk` refuses the rest without a prompt.
 */
const runReadOnly = (prompt: string, cwd: string, extraDirs: string[]) =>
  new Promise<number>((resolve) => {
    const child = spawn(
      'claude',
      [
        '-p',
        '--tools',
        'Read,Glob,Grep,Bash',
        '--allowedTools',
        'Read',
        'Glob',
        'Grep',
        'Bash(git log:*)',
        'Bash(git show:*)',
        'Bash(git diff:*)',
        'Bash(git blame:*)',
        'Bash(git branch:*)',
        '--permission-mode',
        'dontAsk',
        ...extraDirs.flatMap((dir) => ['--add-dir', dir]),
      ],
      { cwd, stdio: ['pipe', 'inherit', 'inherit'] },
    )
    child.on('error', (error) => resolve(fail(`could not start claude: ${error.message}`)))
    child.on('exit', (code) => resolve(code ?? 0))
    child.stdin.end(prompt)
  })

/** `--prompt` prints it, `--open` hands it to the desktop app, else a terminal session runs it. */
const deliver = async (options: Options, prompt: string, cwd: string) => {
  if (options.flags.has('--prompt')) {
    out(prompt)
    return 0
  }
  if (options.flags.has('--open')) {
    if (prompt.length > CLAUDE_PROMPT_LIMIT)
      return fail(
        `the prompt is ${prompt.length} characters, over the ${CLAUDE_PROMPT_LIMIT} a link carries — run without --open`,
      )
    try {
      await openUrl(claudeLink(prompt, cwd))
      out(`Opened in the Claude app, in ${cwd}. Confirm the folder there, then send the prompt.`)
      return 0
    } catch (error) {
      return fail(error instanceof Error ? error.message : String(error))
    }
  }
  return runInteractive(prompt, cwd)
}

const workingDir = (project: ProjectSummary, memory: MemoryReport | null) =>
  project.cwdExists && project.cwd ? project.cwd : (memory?.root ?? process.cwd())

// ── cleanup ────────────────────────────────────────────────────────────────────────────────────

export const cleanup = async (options: Options) => {
  const projects = scanProjects(options.home)
  const git = await readProjectsGit(projects)
  const findings = findCleanup(options.home, projects, git)
  const memory = findMemoryIssues(projects, (slug) => readProjectMemory(options.home, slug))
  const t = en

  if (options.json) printJson({ home: options.home, findings, memory })
  else if (options.flags.has('--prompt')) {
    if (findings.length === 0) return fail('nothing to tidy, so no prompt')
    out(t.cleanup.prompt(options.home, findings, new Date().toISOString().slice(0, 10)))
  } else {
    if (findings.length === 0) out('Nothing to tidy.')
    const kinds = [...new Set(findings.map((finding) => finding.kind))]
    for (const kind of kinds) {
      const group = findings.filter((finding) => finding.kind === kind)
      out(`${t.cleanup.kinds[kind].title} (${group.length})`)
      for (const finding of group) {
        const target = finding.target ? `  → ${finding.target.cwd ?? finding.target.slug}` : ''
        out(`  ${finding.cwd ?? finding.slug}${target}`)
      }
      out()
    }
    if (memory.length > 0) {
      out(`${t.cleanup.memoryTitle} (${memory.length})`)
      for (const entry of memory)
        out(`  ${pad(entry.label, 32)} ${t.cleanup.memoryIssues(entry.total)}`)
      out()
    }
    if (findings.length > 0)
      out(
        'Run `claude-context-viewer cleanup --prompt` for the prompt that tidies it, to paste into Claude Code.',
      )
  }
  return findings.length > 0 ? 1 : 0
}

// ── memory ─────────────────────────────────────────────────────────────────────────────────────

export const memory = (options: Options) => {
  const t = en
  if (
    options.flags.has('--all') ||
    (!options.project && !findProject(scanProjects(options.home), undefined))
  ) {
    // Outside any project: every project's count.
    const projects = scanProjects(options.home)
    const found = findMemoryIssues(projects, (slug) => readProjectMemory(options.home, slug))
    if (options.json) printJson(found)
    else if (found.length === 0) out('Every memory folder adds up.')
    else
      for (const entry of found) {
        const detail = Object.entries(entry.issues)
          .map(
            ([kind, count]) =>
              `${count} ${t.cleanup.memoryKinds[kind as keyof typeof t.cleanup.memoryKinds]}`,
          )
          .join(', ')
        out(`${pad(entry.label, 32)} ${detail}`)
      }
    return found.length > 0 ? 1 : 0
  }

  const project = projectOrFail(options)
  if (!project) return 2
  const report = readProjectMemory(options.home, project.slug)
  if (!report?.root) {
    out(`${project.label} has no memory folder.`)
    return 0
  }
  if (options.flags.has('--prompt')) {
    out(buildFixPrompt(report, t))
    return report.issues.length > 0 ? 1 : 0
  }
  if (options.json) printJson(report.issues)
  else {
    const index = report.index
    out(`${report.root}`)
    out(
      `${report.files.length} files${index ? `, MEMORY.md ${index.loadedLines}/${INDEX_MAX_LINES} lines loaded${index.cutBy ? ' — cut short' : ''}` : ', no MEMORY.md'}`,
    )
    if (report.issues.length === 0) out('Everything adds up.')
    for (const issue of report.issues)
      out(
        `  ${issue.file}  ${t.memory.issues[issue.kind]} ${issue.kind === 'orphan' ? '' : issue.detail}`.trimEnd(),
      )
  }
  return report.issues.length > 0 ? 1 : 0
}

// ── audit and fix ──────────────────────────────────────────────────────────────────────────────

export const audit = async (options: Options) => {
  const project = projectOrFail(options)
  if (!project) return 2
  const report = readProjectMemory(options.home, project.slug)
  if (!report?.root) return fail(`${project.label} has no memory folder`)
  const t = en
  const cwd = workingDir(project, report)
  const prompt = t.audit.prompt(
    report.root,
    report.files.length,
    project.cwdExists ? project.cwd : null,
  )
  if (options.flags.has('--run'))
    return runReadOnly(`${prompt}\n\n${t.audit.readOnly}`, cwd, [report.root])
  return deliver(options, prompt, cwd)
}

/** Sorts the memory into what belongs in the repository and what stays, run like `audit`. */
export const promote = async (options: Options) => {
  const project = projectOrFail(options)
  if (!project) return 2
  const report = readProjectMemory(options.home, project.slug)
  if (!report?.root) return fail(`${project.label} has no memory folder`)
  const t = en
  const cwd = workingDir(project, report)
  const prompt = t.promote.prompt(
    report.root,
    report.files.length,
    project.cwdExists ? project.cwd : null,
  )
  if (options.flags.has('--run'))
    return runReadOnly(`${prompt}\n\n${t.promote.readOnly}`, cwd, [report.root])
  return deliver(options, prompt, cwd)
}

export const fix = async (options: Options) => {
  const project = projectOrFail(options)
  if (!project) return 2
  const report = readProjectMemory(options.home, project.slug)
  if (!report?.root) return fail(`${project.label} has no memory folder`)
  if (report.issues.length === 0) {
    out('Nothing to fix: the memory adds up.')
    return 0
  }
  return deliver(options, buildFixPrompt(report, en), workingDir(project, report))
}

// ── context ────────────────────────────────────────────────────────────────────────────────────

const GROUP_ORDER = ['system', 'instructions', 'capabilities', 'session', 'runtime'] as const

/** Every session whose id starts with `wanted`, across all projects: an id is unique among them. */
const sessionsStarting = (home: string, projects: ProjectSummary[], wanted: string) =>
  projects.flatMap((project) => {
    let names: string[]
    try {
      names = fs.readdirSync(path.join(home, 'projects', project.slug))
    } catch {
      return []
    }
    return names
      .filter((name) => name.endsWith('.jsonl') && name.startsWith(wanted))
      .map((name) => ({ slug: project.slug, id: name.slice(0, -'.jsonl'.length) }))
  })

/** The session `context` is asked about: the one an id or its start names, else the newest. */
const sessionFor = (options: Options): SessionPayload | number => {
  const projects = scanProjects(options.home)
  const wanted = options.args[0]
  if (wanted) {
    const hits = sessionsStarting(options.home, projects, wanted)
    if (hits.length > 1)
      return fail(
        `${wanted} is the start of ${hits.length} sessions — give more of the id: ${hits
          .slice(0, 4)
          .map((hit) => hit.id.slice(0, wanted.length + 6))
          .join(', ')}`,
      )
    const [hit] = hits
    const payload = hit ? readSession(options.home, hit.slug, hit.id) : null
    return (
      payload ?? fail(`no session ${wanted} — a session is named by its id, or the start of it`)
    )
  }
  const project = projectOrFail(options)
  if (!project) return 2
  const newest = readSessions(options.home, project.slug)?.[0]
  if (!newest) return fail(`${project.label} has no session`)
  return (
    readSession(options.home, project.slug, newest.id) ??
    fail(`could not read session ${newest.id}`)
  )
}

export const context = (options: Options) => {
  const payload = sessionFor(options)
  if (typeof payload === 'number') return payload
  if (options.json) {
    printJson(payload)
    return 0
  }
  const s = payload.session
  out(`${s.title ?? s.firstPrompt?.split('\n')[0]?.slice(0, 80) ?? s.id}`)
  out(`${payload.cwd ?? payload.slug} · ${s.id} · ${s.cliVersion ?? '?'}`)
  out()
  const fold = payload.current ?? { layers: payload.layers, chars: payload.chars }
  if (payload.current)
    out(`In context now (since the last of ${payload.compactions.length} compactions):`)
  for (const group of GROUP_ORDER) {
    const layers = fold.layers.filter((layer) => layer.group === group)
    if (layers.length === 0) continue
    const chars = layers.reduce((sum, layer) => sum + layer.chars, 0)
    out(`${pad(group, 14)} ≈${kTokens(chars)}`)
    for (const layer of [...layers].sort((a, b) => b.chars - a.chars))
      out(
        `  ${pad(layer.label, 40)} ≈${kTokens(layer.chars)}${layer.occurrences > 1 ? ` ×${layer.occurrences}` : ''}`,
      )
  }
  out(`${pad('total', 14)} ≈${kTokens(fold.chars)}`)
  if (payload.api?.latest) {
    const system = payload.api.latest.system.reduce((sum, block) => sum + block.chars, 0)
    const tools = payload.api.latest.tools.reduce((sum, tool) => sum + tool.chars, 0)
    out()
    out(
      `Last request: ${payload.api.last?.model ?? '?'}, system prompt ≈${kTokens(system)}, ${payload.api.latest.tools.length} tools ≈${kTokens(tools)}`,
    )
  }
  return 0
}

// ── why ────────────────────────────────────────────────────────────────────────────────────────

export const why = (options: Options) => {
  const wanted = options.args[0]
  if (!wanted) return fail('name a file: claude-context-viewer why <file>')
  const file = path.resolve(wanted)
  const real = fs.existsSync(file) ? fs.realpathSync(file) : file
  const projects = scanProjects(options.home).filter((project) => !project.isTransient)
  const here = findProject(projects, options.project)
  // The project asked about first, then every other one: a user-level file loads everywhere.
  const order = here ? [here, ...projects.filter((project) => project !== here)] : projects
  const hits: { project: string; how: string }[] = []

  // A user-level or managed file loads the same way in every project: said once, for all.
  const everywhere = new Set(['user', 'user-rule', 'managed'])
  let sharedSaid = false
  for (const project of order) {
    const instructions = readInstructions(options.home, project.slug)
    for (const source of instructions?.sources ?? []) {
      if (source.path !== real && source.path !== file) continue
      // A CLAUDE.md below another project's directory is nested there, but only worth saying
      // when a session of that project actually went in and loaded it.
      if (source.kind === 'nested' && source.seenInSessions === 0) continue
      const shared = everywhere.has(source.kind)
      if (shared && sharedSaid) continue
      sharedSaid ||= shared
      const when = {
        start: 'loaded at the start of every session',
        'on-demand': 'loaded the first time Claude works in that folder',
        empty: 'read, but empty',
        absent: 'not on disk',
        skipped: 'on disk but kept out',
      }[source.status]
      const patterns = source.patterns ? ` (when touching ${source.patterns.join(', ')})` : ''
      const seen = instructions?.recorded
        ? `, seen in ${source.seenInSessions}/${instructions.recorded} sessions`
        : ''
      hits.push({
        project: shared ? 'every project' : project.label,
        how: `${source.kind}: ${when}${patterns}${seen}${source.note ? ` — ${source.note}` : ''}`,
      })
    }
    if (project.memoryFiles === 0) continue
    const report = readProjectMemory(options.home, project.slug)
    if (report?.root && path.dirname(real) === report.root) {
      const name = path.basename(real)
      const indexed = report.index?.content.includes(`(${name})`)
      hits.push({
        project: project.label,
        how:
          name === 'MEMORY.md'
            ? `memory index: loaded at the start of every session, first ${INDEX_MAX_LINES} lines or 25 KB`
            : `memory file: recalled when it seems relevant${indexed ? '' : ' — but it has no line in MEMORY.md'}`,
      })
    }
  }

  if (options.json) printJson({ file: real, hits })
  else if (hits.length === 0) out(`${real} is not loaded by any project Claude Code has run in.`)
  else {
    out(real)
    for (const hit of hits) out(`  ${pad(hit.project, 28)} ${hit.how}`)
  }
  return hits.length > 0 ? 0 : 1
}

// ── doctor ─────────────────────────────────────────────────────────────────────────────────────

export const doctor = async (options: Options) => {
  const projects = scanProjects(options.home)
  const kept = projects.filter((project) => !project.isTransient)
  const git = await readProjectsGit(projects)
  const findings = findCleanup(options.home, projects, git)
  const memoryIssues = findMemoryIssues(projects, (slug) => readProjectMemory(options.home, slug))
  const nearCap = kept.flatMap((project) => {
    if (project.memoryFiles === 0) return []
    const index = readProjectMemory(options.home, project.slug)?.index
    if (!index) return []
    return index.cutBy || index.loadedLines >= INDEX_MAX_LINES * 0.8
      ? [{ label: project.label, lines: index.lines, cut: !!index.cutBy }]
      : []
  })
  const here = findProject(projects, options.project)
  const inventory = readInventory(options.home, here?.cwd ?? null)
  const descriptions = inventory.items.reduce((sum, item) => sum + item.descriptionChars, 0)

  const report = {
    home: options.home,
    projects: kept.length,
    sessions: kept.reduce((sum, project) => sum + project.sessions, 0),
    cleanup: findings.length,
    memory: memoryIssues.map((entry) => ({ project: entry.label, problems: entry.total })),
    indexNearCap: nearCap,
    inventory: {
      project: here?.label ?? null,
      items: inventory.items.length,
      tokens: Math.round(descriptions / 4),
    },
  }
  if (options.json) printJson(report)
  else {
    const mark = (ok: boolean) => (ok ? '✓' : '!')
    out(`${options.home}`)
    out(`  ${report.projects} projects, ${report.sessions} sessions`)
    out(
      `${mark(findings.length === 0)} cleanup: ${findings.length ? `${findings.length} to tidy — claude-context-viewer cleanup` : 'nothing to tidy'}`,
    )
    out(
      `${mark(memoryIssues.length === 0)} memory: ${
        memoryIssues.length
          ? memoryIssues.map((entry) => `${entry.label} ${entry.total}`).join(', ') +
            ' — claude-context-viewer memory <project>'
          : 'every folder adds up'
      }`,
    )
    out(
      `${mark(nearCap.length === 0)} MEMORY.md size: ${
        nearCap.length
          ? nearCap
              .map((entry) => `${entry.label} ${entry.lines} lines${entry.cut ? ' (cut)' : ''}`)
              .join(', ')
          : `every index well under ${INDEX_MAX_LINES} lines`
      }`,
    )
    out(
      `  skills and agents${here ? ` for ${here.label}` : ''}: ${inventory.items.length}, descriptions ≈${kTokens(descriptions)} in every session`,
    )
  }
  return findings.length + memoryIssues.length + nearCap.length > 0 ? 1 : 0
}
