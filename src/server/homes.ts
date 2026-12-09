import fs from 'fs'
import os from 'os'
import path from 'path'
import type { HomeCandidate } from '../shared/types'
import { defaultHome, expandHome, isClaudeHome, listSlugs, projectsHome } from './paths'

/**
 * Where the Claude desktop app keeps its data, per platform. Each Cowork session runs Claude Code
 * with a config folder of its own under `local-agent-mode-sessions/<account>/<organisation>/`,
 * so its transcripts, memory and settings never reach `~/.claude`.
 */
const desktopDataDirs = () => {
  const home = os.homedir()
  if (process.platform === 'darwin')
    return [path.join(home, 'Library', 'Application Support', 'Claude')]
  if (process.platform === 'win32')
    return process.env.APPDATA ? [path.join(process.env.APPDATA, 'Claude')] : []
  return [path.join(process.env.XDG_CONFIG_HOME ?? path.join(home, '.config'), 'Claude')]
}

const subdirs = (dir: string) => {
  try {
    return fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => path.join(dir, entry.name))
  } catch {
    return []
  }
}

/** A Cowork folder is named after the session that owns it, `…/<session>/.claude`. */
const coworkName = (dir: string) => path.basename(path.dirname(dir))

/**
 * Every Cowork session's own config folder: `<session>/.claude`, and the long-lived agent's
 * `agent/<name>/.claude`. A fixed number of readdirs, never a walk.
 */
export const discoverCoworkHomes = (roots = desktopDataDirs()) => {
  const found: string[] = []
  for (const root of roots) {
    for (const account of subdirs(path.join(root, 'local-agent-mode-sessions'))) {
      for (const organisation of subdirs(account)) {
        for (const session of subdirs(organisation)) {
          const own = path.join(session, '.claude')
          if (isClaudeHome(own)) found.push(own)
          if (path.basename(session) === 'agent')
            for (const agent of subdirs(session)) {
              const inner = path.join(agent, '.claude')
              if (isClaudeHome(inner)) found.push(inner)
            }
        }
      }
    }
  }
  return found
}

/** A folder described from its directory listing alone — the picker must open instantly. */
export const describeHome = (dir: string, kind: HomeCandidate['kind'] = 'cli'): HomeCandidate => {
  const slugs = listSlugs(dir)
  let lastActive: Date | null = null
  let memoryFolders = 0
  for (const slug of slugs) {
    const folder = path.join(projectsHome(dir), slug)
    try {
      const modified = fs.statSync(folder).mtime
      if (!lastActive || modified > lastActive) lastActive = modified
      // A `memory/` folder is created empty for every session, throwaway ones included; only one
      // holding a memory file has anything to say.
      const memory = path.join(folder, 'memory')
      if (fs.existsSync(memory) && fs.readdirSync(memory).some((name) => name.endsWith('.md')))
        memoryFolders += 1
    } catch {
      // A folder removed between the listing and the stat is not worth failing the picker for.
    }
  }
  return {
    path: dir,
    label:
      kind === 'cowork'
        ? `Cowork · ${coworkName(dir)}`
        : dir.startsWith(os.homedir())
          ? `~${dir.slice(os.homedir().length)}`
          : dir,
    isDefault: dir === defaultHome(),
    kind,
    projects: slugs.length,
    memoryFolders,
    lastActive: lastActive ? lastActive.toISOString() : null,
  }
}

/**
 * The folders worth offering: the default, whatever `CLAUDE_CONFIG_DIR` points at, and any
 * `~/.claude-*` sibling — the usual shape of a second profile. A bounded readdir of the home
 * directory, never a walk of it.
 */
export const discoverHomes = () => {
  const found = new Set<string>([defaultHome()])
  if (process.env.CLAUDE_CONFIG_DIR) found.add(path.resolve(process.env.CLAUDE_CONFIG_DIR))
  try {
    for (const entry of fs.readdirSync(os.homedir(), { withFileTypes: true })) {
      if (entry.isDirectory() && /^\.claude(-|$)/.test(entry.name))
        found.add(path.join(os.homedir(), entry.name))
    }
  } catch {
    // An unreadable home directory leaves the default alone in the list.
  }
  const cli = [...found].filter(isClaudeHome).map((dir) => describeHome(dir))
  // Cowork folders after the CLI's, most recently active first: there is one per session.
  const cowork = discoverCoworkHomes()
    .filter((dir) => !found.has(dir))
    .map((dir) => describeHome(dir, 'cowork'))
    .filter((one) => one.projects > 0)
    .sort((a, b) => (b.lastActive ?? '').localeCompare(a.lastActive ?? ''))
  return [...cli, ...cowork]
}

/** What the path field gets back: the folder described, or why it was refused. */
export const checkHome = (asked: string) => {
  const dir = path.resolve(expandHome(asked.trim()))
  if (!fs.existsSync(dir)) return { error: `nothing at ${dir}` }
  if (!fs.statSync(dir).isDirectory()) return { error: `${dir} is a file, not a folder` }
  if (!isClaudeHome(dir))
    return { error: `${dir} has no projects/ folder — it is not a Claude Code folder` }
  return {
    home: describeHome(dir, discoverCoworkHomes().includes(dir) ? 'cowork' : 'cli'),
  }
}
