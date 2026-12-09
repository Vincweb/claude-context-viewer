import { WELCOME_PATH, projectPath, projectsPath } from '../../shared/routes'
import { useT } from '../i18n'
import type { Route } from '../router'
import type { Watch } from '../watch'
import { Logo } from './Logo'
import { Link } from './ui'

/** `/Users/someone/.claude` reads as `~/.claude`, which is how anyone would say it. */
const shortHome = (home: string) => home.replace(/^\/Users\/[^/]+|^\/home\/[^/]+/, '~')

/**
 * Holds the page still while it is being read. Changes on disk are still counted, shown beside
 * the glyph, and taken in the moment it is resumed.
 */
const PauseButton = ({ watch }: { watch: Watch }) => {
  const t = useT()
  return (
    <button
      type="button"
      onClick={watch.togglePause}
      aria-pressed={watch.paused}
      title={watch.paused ? t.header.resumeHint(watch.pending) : t.header.pauseHint}
      className={
        watch.paused
          ? 'shrink-0 rounded-lg border border-warn-line bg-warn-bg px-2 py-0.5 text-[12px] whitespace-nowrap tabular-nums'
          : 'shrink-0 rounded-lg border border-line bg-panel px-2 py-0.5 text-[12px] whitespace-nowrap text-muted transition-colors hover:border-line-strong'
      }
    >
      {watch.paused
        ? `▶ ${t.header.resume}${watch.pending > 0 ? ` · ${watch.pending}` : ''}`
        : `⏸ ${t.header.pause}`}
    </button>
  )
}

export const Header = ({ route, watch }: { route: Route; watch: Watch }) => {
  const t = useT()
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-bg/85 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-3">
        <Link
          to={WELCOME_PATH}
          className="flex shrink-0 items-center gap-2 !text-text no-underline"
        >
          <Logo />
          <span className="font-serif text-[16px] tracking-tight whitespace-nowrap">
            claude-context
          </span>
        </Link>

        {route.view !== 'welcome' && route.home && (
          <nav className="flex min-w-0 items-center gap-2 text-muted">
            <span aria-hidden className="text-faint">
              /
            </span>
            <Link to={projectsPath(route.home)} className="truncate font-mono text-[12px]">
              {shortHome(route.home)}
            </Link>
            {route.view === 'session' && (
              <>
                <span aria-hidden className="text-faint">
                  /
                </span>
                <Link to={projectPath(route.home, route.slug)}>{t.header.project}</Link>
              </>
            )}
          </nav>
        )}

        {route.view !== 'welcome' && route.home && (
          <span className="ml-auto">
            <PauseButton watch={watch} />
          </span>
        )}

        {route.view !== 'welcome' && (
          <Link
            to={WELCOME_PATH}
            className={`${route.home ? '' : 'ml-auto '}shrink-0 text-[12px] whitespace-nowrap text-muted`}
          >
            {t.header.changeFolder}
          </Link>
        )}
      </div>
    </header>
  )
}
