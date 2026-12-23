import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { projectPath } from '../../shared/routes'
import type { ProjectSummary } from '../../shared/types'
import { cx } from '../cx'
import { useT } from '../i18n'
import { pickProjects } from '../projects'
import { useProjects } from '../queries'
import { navigate } from '../router'
import { Mono, Muted } from './ui'

/** The shortcut as this machine's keyboard writes it. */
const SHORTCUT =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K'

/**
 * From anywhere to a project, by its name: ⌘K, a few letters, Enter. The list of projects is
 * the one every page already holds, so opening this reads nothing.
 */
export const Palette = ({ home }: { home: string }) => {
  const t = useT()
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [at, setAt] = useState(0)
  const { data } = useProjects(home, { enabled: open })
  const found = pickProjects(data?.projects ?? [], query)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') return
      event.preventDefault()
      setOpen((was) => !was)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (open && !element.open) element.showModal()
    if (!open && element.open) element.close()
  }, [open])

  const close = () => {
    setOpen(false)
    setQuery('')
    setAt(0)
  }

  const go = (project: ProjectSummary | undefined) => {
    if (!project) return
    close()
    navigate(projectPath(home, project.slug))
  }

  const onKeyDown = (event: ReactKeyboardEvent) => {
    if (event.key === 'Enter') go(found[at])
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    const step = event.key === 'ArrowDown' ? 1 : -1
    setAt((was) => (found.length ? (was + step + found.length) % found.length : 0))
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t.projects.palette.open}
        title={t.projects.palette.open}
        className="flex shrink-0 items-center gap-2 rounded-lg border border-line bg-panel px-2.5 py-1 text-[12px] whitespace-nowrap text-muted transition-colors hover:border-line-strong"
      >
        <span className="hidden md:inline">{t.projects.palette.open}</span>
        <kbd className="font-mono text-[11px] text-faint">{SHORTCUT}</kbd>
      </button>
      <dialog
        ref={dialog}
        onClose={close}
        // The dialog itself is only ever hit through its backdrop; the content sits in a child.
        onClick={(event) => {
          if (event.target === dialog.current) close()
        }}
        className="mx-auto mt-[14vh] w-[min(560px,92vw)] rounded-xl border border-line bg-panel p-0 text-text shadow-lift backdrop:bg-text/25 open:animate-pop"
      >
        <input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setAt(0)
          }}
          onKeyDown={onKeyDown}
          placeholder={t.projects.palette.placeholder}
          aria-label={t.projects.palette.open}
          role="combobox"
          aria-expanded
          aria-controls="palette-list"
          aria-activedescendant={found.length ? `palette-${at}` : undefined}
          className="w-full border-b border-line bg-transparent px-4 py-3 text-[15px] outline-none placeholder:text-faint"
        />
        <ul id="palette-list" role="listbox" className="max-h-[50vh] overflow-auto py-1">
          {found.map((project, index) => (
            <li
              key={project.slug}
              id={`palette-${index}`}
              role="option"
              aria-selected={index === at}
              onClick={() => go(project)}
              onMouseMove={() => setAt(index)}
              className={cx('cursor-pointer px-4 py-1.5', index === at && 'bg-code-bg')}
            >
              <span className="block truncate font-medium">{project.label}</span>
              <span className="block truncate">
                <Mono>
                  <Muted>{project.cwd ?? project.slug}</Muted>
                </Mono>
              </span>
            </li>
          ))}
        </ul>
        {data && found.length === 0 && (
          <p className="px-4 py-3 text-muted">{t.projects.palette.none}</p>
        )}
        <p className="border-t border-line-soft px-4 py-2 text-[12px] text-faint">
          {t.projects.palette.hint}
        </p>
      </dialog>
    </>
  )
}
