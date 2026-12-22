import type { SessionSummary } from '../../shared/types'
import { sessionPath } from '../../shared/routes'
import { bytes, tokens, truncate, useWhen } from '../format'
import { useT } from '../i18n'
import { Badge, Link, Mono, Muted, Panel } from './ui'

/** `claude-` is on every model name: dropped, so the part that differs fits the column. */
const shortModel = (model: string) => model.replace(/^claude-/, '')

/** The window at the last request, as a figure and as a share of the fullest window listed. */
const Window = ({ session, widest }: { session: SessionSummary; widest: number }) => {
  const t = useT()
  const { window } = session
  if (!window) return <Muted>—</Muted>
  return (
    <span className="block w-36">
      <span className="flex items-baseline justify-between gap-2 whitespace-nowrap tabular-nums">
        <span>{tokens(window.now)}</span>
        {window.peak > window.now && <Muted>{t.project.peak(tokens(window.peak))}</Muted>}
      </span>
      <span className="mt-1 block h-1.5 rounded-full bg-code-bg" aria-hidden>
        <span
          className="block h-full rounded-full bg-clay"
          style={{ width: `${Math.max(2, (window.now / widest) * 100)}%` }}
        />
      </span>
    </span>
  )
}

/**
 * A project's sessions, each one named by what it was for and weighed by the one figure that was
 * measured: how full its window was at the last request.
 */
export const SessionsTable = ({
  home,
  slug,
  sessions,
}: {
  home: string
  slug: string
  sessions: SessionSummary[]
}) => {
  const t = useT()
  const when = useWhen()
  const columns = t.project.columns
  const badges = t.session.badges
  const widest = Math.max(...sessions.map((session) => session.window?.peak ?? 0), 1)

  return (
    <Panel className="overflow-x-auto">
      <table className="w-full min-w-[46rem] border-collapse">
        <thead>
          <tr className="border-b border-line text-left text-faint">
            <th className="w-[46%] px-3 py-2 font-medium">{columns.session}</th>
            <th className="px-3 py-2 font-medium">{columns.window}</th>
            <th className="px-3 py-2 font-medium">{columns.compacted}</th>
            <th className="px-3 py-2 font-medium">{columns.model}</th>
            <th className="px-3 py-2 font-medium">{columns.size}</th>
            <th className="px-3 py-2 font-medium">{columns.lastActive}</th>
          </tr>
        </thead>
        <tbody>
          {sessions.map((session) => (
            <tr key={session.id} className="border-b border-line last:border-0 hover:bg-code-bg">
              <td className="max-w-0 px-3 py-2">
                <span className="block truncate">
                  <Link to={sessionPath(home, slug, session.id)}>
                    {session.title ?? truncate(session.firstPrompt ?? session.id, 90)}
                  </Link>
                </span>
                <span className="mt-0.5 flex min-w-0 items-center gap-2">
                  {session.origin && <Badge tone="accent">{badges[session.origin]}</Badge>}
                  {session.subagents > 0 && <Badge>{badges.subagents(session.subagents)}</Badge>}
                  <span className="min-w-0 truncate">
                    <Mono>
                      <Muted>
                        {session.id.slice(0, 8)}
                        {session.gitBranch && ` · ${session.gitBranch}`}
                      </Muted>
                    </Mono>
                  </span>
                </span>
              </td>
              <td className="px-3 py-2">
                <Window session={session} widest={widest} />
              </td>
              <td className="px-3 py-2 tabular-nums whitespace-nowrap">
                <Muted>
                  {session.window?.compactions ? `×${session.window.compactions}` : '—'}
                </Muted>
              </td>
              <td className="px-3 py-2 whitespace-nowrap">
                <Mono>
                  <Muted>{session.window?.model ? shortModel(session.window.model) : '—'}</Muted>
                </Mono>
              </td>
              <td className="px-3 py-2 tabular-nums whitespace-nowrap">
                <Muted>{bytes(session.bytes)}</Muted>
              </td>
              <td className="px-3 py-2 whitespace-nowrap">
                <Muted>{when(session.lastActive)}</Muted>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  )
}
