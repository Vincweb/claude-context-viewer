import { useSyncExternalStore } from 'react'
import { CLEANUP_PATH, PROJECTS_PATH, PROJECT_PATH, SESSION_PATH } from '../shared/routes'

export type Route = {
  view: 'welcome' | 'projects' | 'project' | 'session' | 'cleanup'
  /** The Claude folder the URL carries; empty on the picker. */
  home: string
  slug: string
  id: string
  /** Which tab of a project is open; empty for the first. */
  tab: string
}

const parse = (): Route => {
  const url = new URL(window.location.href)
  const pathname = url.pathname.replace(/\/+$/, '') || '/'
  const view =
    pathname === SESSION_PATH
      ? 'session'
      : pathname === PROJECT_PATH
        ? 'project'
        : pathname === PROJECTS_PATH
          ? 'projects'
          : pathname === CLEANUP_PATH
            ? 'cleanup'
            : 'welcome'
  return {
    view,
    home: url.searchParams.get('home') ?? '',
    slug: url.searchParams.get('slug') ?? '',
    id: url.searchParams.get('id') ?? '',
    tab: url.searchParams.get('tab') ?? '',
  }
}

/**
 * One snapshot for the whole page, kept at module level: a hook holding state of its own would
 * give every component a private copy of the URL, and they would drift apart on the first click.
 */
let route = parse()
const listeners = new Set<() => void>()

const publish = () => {
  route = parse()
  for (const listener of listeners) listener()
}

// The back and forward buttons change the URL without asking us.
window.addEventListener('popstate', publish)

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useRoute = () => useSyncExternalStore(subscribe, () => route)

/**
 * `replace` rewrites the current entry rather than adding one, and `stay` keeps the scroll where
 * it is: together, what a tab needs — the address follows the click, the back button still leaves
 * the page, and the page does not jump.
 */
export const navigate = (
  to: string,
  { replace = false, stay = false }: { replace?: boolean; stay?: boolean } = {},
) => {
  if (replace) window.history.replaceState(null, '', to)
  else window.history.pushState(null, '', to)
  if (!stay) window.scrollTo({ top: 0 })
  publish()
}
