import type { MeasuredWindow } from '../../shared/types'
import { exact, moment, tokens } from '../format'
import { useT } from '../i18n'
import { Mono, Muted, Panel, Stat } from './ui'
import { WindowChart } from './WindowChart'

/** The compactions as rows: what the marks on the curve stand for, readable without hovering. */
const Drops = ({ window }: { window: MeasuredWindow }) => {
  const t = useT()
  const words = t.session.window
  return (
    <details className="mt-4 border-t border-line pt-3">
      <summary className="cursor-pointer text-accent transition-colors hover:text-clay">
        {words.table}
      </summary>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left">
          <thead className="text-muted">
            <tr>
              <th className="py-1 pr-4 font-normal">{words.cols.when}</th>
              <th className="py-1 pr-4 font-normal">{words.cols.trigger}</th>
              <th className="py-1 pr-4 text-right font-normal">{words.cols.before}</th>
              <th className="py-1 text-right font-normal">{words.cols.after}</th>
            </tr>
          </thead>
          <tbody>
            {window.drops.map((drop, index) => (
              <tr key={index} className="border-t border-line-soft">
                <td className="py-1 pr-4 whitespace-nowrap">{moment(drop.at, t.locale)}</td>
                <td className="py-1 pr-4">
                  <Muted>{words.triggers[drop.trigger ?? ''] ?? drop.trigger ?? '—'}</Muted>
                </td>
                <td className="py-1 pr-4 text-right tabular-nums">
                  {drop.before === null ? '—' : exact(drop.before, t.locale)}
                </td>
                <td className="py-1 text-right tabular-nums">
                  {drop.after === null ? (
                    <Muted>{words.stopped}</Muted>
                  ) : (
                    exact(drop.after, t.locale)
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

/**
 * The one measured thing on the page, so it comes first: how full the window is, how full it has
 * been, and what a session costs before a word is said back.
 */
export const WindowPanel = ({ window }: { window: MeasuredWindow | null }) => {
  const t = useT()
  const words = t.session.window

  if (!window)
    return (
      <Panel className="p-5">
        <h2 className="font-semibold">{words.title}</h2>
        <p className="mt-1 text-muted">{words.none}</p>
      </Panel>
    )

  // Rounded down: 99.6 % read from the cache is not all of it.
  const cached = Math.floor((window.cached / window.now) * 100)
  return (
    <Panel className="p-5">
      <h2 className="font-semibold">{words.title}</h2>
      <p className="mt-1 max-w-3xl text-muted">{words.hint}</p>

      <div className="mt-5 mb-5 flex flex-wrap gap-x-10 gap-y-4">
        <Stat
          value={tokens(window.now)}
          label={
            <>
              {words.now}
              <span className="block">{words.cached(cached)}</span>
            </>
          }
        />
        <Stat value={tokens(window.peak)} label={words.peak} />
        <Stat
          value={tokens(window.start)}
          label={<span title={words.startHint}>{words.start}</span>}
        />
        <Stat value={exact(window.requests, t.locale)} label={words.requests} />
        <Stat value={tokens(window.output)} label={words.output} />
      </div>

      <WindowChart window={window} />

      {window.models.length > 0 && (
        <p className="mt-3 text-muted">
          {words.models} <Mono>{window.models.join(', ')}</Mono>
        </p>
      )}
      {window.drops.length > 0 && <Drops window={window} />}
    </Panel>
  )
}
