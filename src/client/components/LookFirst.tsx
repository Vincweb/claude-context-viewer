import type { ReactNode } from 'react'
import { cleanupPath, projectPath } from '../../shared/routes'
import { useT } from '../i18n'
import { looksOf, type Look } from '../projects'
import { useLookFirst } from '../queries'
import { Eyebrow, Link, Muted, Panel } from './ui'

/** Past this many projects the panel would be the page; the rest are one click away. */
const SHOWN = 4

const Row = ({ children }: { children: ReactNode }) => (
  <li className="flex items-baseline gap-2.5 border-b border-line-soft px-4 py-2 last:border-0">
    <span aria-hidden className="h-1.5 w-1.5 shrink-0 -translate-y-px rounded-full bg-clay" />
    <span className="min-w-0 flex-1">{children}</span>
  </li>
)

const LookRow = ({ look, home }: { look: Look; home: string }) => {
  const t = useT()
  const said = [
    look.index && (look.index.cut ? t.projects.look.cut : t.projects.look.near)(look.index.lines),
    look.problems > 0 && t.projects.look.problems(look.problems),
  ].filter((part): part is string => !!part)
  return (
    <Row>
      <Link to={projectPath(home, look.slug, 'memory')} className="font-medium">
        {look.label}
      </Link>{' '}
      <Muted>{said.join(' · ')}</Muted>
    </Row>
  )
}

/**
 * What `doctor` reports, at the top of the page it is about: the folders to tidy, the memories
 * that do not add up and the indexes a session no longer reads whole. Each line leads to where it
 * is dealt with. The walk behind it reads every memory, so the table does not wait for it.
 */
export const LookFirst = ({ home }: { home: string }) => {
  const t = useT()
  const { data, isPending, error } = useLookFirst(home)
  // Nothing useful to say about a failure here: the cleanup page says it, and the table stands.
  if (error) return null

  const looks = data ? looksOf(data) : []
  const quiet = data && data.findings.length === 0 && looks.length === 0

  return (
    <Panel className="mb-6 overflow-hidden">
      <div className="flex items-baseline justify-between gap-3 border-b border-line-soft px-4 pt-3">
        <Eyebrow>{t.projects.look.title}</Eyebrow>
        <Link to={cleanupPath(home)} className="text-[12px] whitespace-nowrap">
          {t.projects.look.openCleanup}
        </Link>
      </div>
      {isPending && <p className="px-4 py-3 text-muted">{t.projects.look.loading}</p>}
      {quiet && <p className="px-4 py-3 text-muted">{t.projects.look.none}</p>}
      {data && !quiet && (
        <ul>
          {data.findings.length > 0 && (
            <Row>
              <Link to={cleanupPath(home)} className="font-medium">
                {t.projects.look.tidy(data.findings.length)}
              </Link>{' '}
              <Muted>{t.projects.look.tidyHint}</Muted>
            </Row>
          )}
          {looks.slice(0, SHOWN).map((look) => (
            <LookRow key={look.slug} look={look} home={home} />
          ))}
          {looks.length > SHOWN && (
            <Row>
              <Link to={cleanupPath(home)}>{t.projects.look.more(looks.length - SHOWN)}</Link>
            </Row>
          )}
        </ul>
      )}
    </Panel>
  )
}
