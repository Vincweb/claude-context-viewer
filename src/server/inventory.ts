import fs from 'fs'
import path from 'path'
import type { InventoryItem, InventoryPayload } from '../shared/types'

/**
 * One top-level scalar from a frontmatter block. A folded or literal block (`>` or `|`) takes the
 * indented lines under it, which is how long skill descriptions are usually written.
 */
const scalar = (head: string, key: string) => {
  const lines = head.split(/\r?\n/)
  const at = lines.findIndex((line) => line.startsWith(`${key}:`))
  if (at < 0) return null
  const value = (lines[at] ?? '').slice(key.length + 1).trim()
  if (!/^[>|][+-]?$/.test(value)) return value.replace(/^['"]|['"]$/g, '') || null
  const body: string[] = []
  for (const line of lines.slice(at + 1)) {
    if (line.trim() !== '' && !/^\s/.test(line)) break
    body.push(line.trim())
  }
  return body.join(value.startsWith('|') ? '\n' : ' ').trim() || null
}

const describe = (file: string) => {
  try {
    const raw = fs.readFileSync(file, 'utf8')
    const head = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw)?.[1] ?? ''
    return { name: scalar(head, 'name'), description: scalar(head, 'description') }
  } catch {
    return { name: null, description: null }
  }
}

const list = (dir: string) => {
  try {
    return fs.readdirSync(dir, { withFileTypes: true })
  } catch {
    return []
  }
}

/**
 * Everything of one kind under one root: skills are folders holding a `SKILL.md`, agents,
 * commands and output styles are `.md` files, and agent memory is a folder per agent.
 */
const collect = (
  root: string,
  scope: InventoryItem['scope'],
  plugin: string | null,
): InventoryItem[] => {
  const items: InventoryItem[] = []
  const add = (kind: InventoryItem['kind'], file: string, fallback: string) => {
    const { name, description } = kind === 'agent-memory' ? describeNone() : describe(file)
    items.push({
      kind,
      scope,
      plugin,
      name: name ?? fallback,
      description,
      descriptionChars: description?.length ?? 0,
      path: file,
    })
  }
  for (const entry of list(path.join(root, 'skills'))) {
    const file = path.join(root, 'skills', entry.name, 'SKILL.md')
    if (fs.existsSync(file)) add('skill', file, entry.name)
  }
  for (const [folder, kind] of [
    ['agents', 'agent'],
    ['commands', 'command'],
    ['output-styles', 'style'],
  ] as const) {
    for (const entry of list(path.join(root, folder)))
      if (entry.isFile() && entry.name.endsWith('.md'))
        add(kind, path.join(root, folder, entry.name), entry.name.replace(/\.md$/, ''))
  }
  for (const folder of ['agent-memory', 'agent-memory-local'])
    for (const entry of list(path.join(root, folder)))
      if (entry.isDirectory()) add('agent-memory', path.join(root, folder, entry.name), entry.name)
  return items
}

const describeNone = () => ({ name: null, description: null })

/** Plugins Claude Code records as installed, for everyone or for this directory. */
const installedPlugins = (home: string, cwd: string | null) => {
  try {
    const raw: unknown = JSON.parse(
      fs.readFileSync(path.join(home, 'plugins', 'installed_plugins.json'), 'utf8'),
    )
    if (typeof raw !== 'object' || raw === null || !('plugins' in raw)) return []
    const plugins = raw.plugins
    if (typeof plugins !== 'object' || plugins === null) return []
    const found: { id: string; root: string }[] = []
    for (const [id, installs] of Object.entries(plugins as Record<string, unknown>)) {
      if (!Array.isArray(installs)) continue
      for (const install of installs as unknown[]) {
        if (typeof install !== 'object' || install === null) continue
        const one = install as Record<string, unknown>
        const root = typeof one.installPath === 'string' ? one.installPath : null
        const scope = one.scope
        const project = typeof one.projectPath === 'string' ? one.projectPath : null
        if (!root) continue
        if (scope === 'user' || (cwd && project === cwd)) {
          found.push({ id, root })
          break
        }
      }
    }
    return found
  } catch {
    return []
  }
}

/**
 * The skills, sub-agents, commands and output styles a session in this directory can be offered,
 * from the user's folder, the repository's `.claude/` and installed plugins — plus any sub-agent
 * memory folders. A skill's or agent's description is what sits in context up front; its body is
 * only read when it is used.
 */
export const readInventory = (home: string, cwd: string | null): InventoryPayload => {
  const items = [
    ...collect(home, 'user', null),
    ...(cwd ? collect(path.join(cwd, '.claude'), 'project', null) : []),
    ...installedPlugins(home, cwd).flatMap((plugin) => collect(plugin.root, 'plugin', plugin.id)),
  ]
  return { cwd, items }
}
