import type { WindowHolds } from '../../shared/types'
import { exact, tokens, truncate, useWhen, weighed } from '../format'
import { useT } from '../i18n'
import { toolName, unweighed, weigh } from '../window'
import { Mono, Muted, Panel } from './ui'

/** A row of the window: what it is, how much of the window it takes, and how many there are. */
const Row = ({
  label,
  hint,
  share,
  value,
  count,
  hollow = false,
  index,
}: {
  label: string
  hint: string
  share: number
  value: string
  count?: string
  hollow?: boolean
  index: number
}) => (
  <li className="border-b border-line-soft py-2.5 last:border-0">
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 sm:grid-cols-[11rem_minmax(0,1fr)_5rem_2.5rem]">
      <span className="font-medium">{label}</span>
      <span className="order-last col-span-2 h-3 sm:order-none sm:col-span-1" aria-hidden>
        <span
          className="animate-grow-x origin-left block h-full rounded-r-[4px]"
          style={{
            width: `${Math.max(0.6, share * 100)}%`,
            // Tinted rather than filled: this stretch was measured, and nothing weighed it.
            background: hollow ? 'var(--color-sand)' : 'var(--color-clay)',
            animationDelay: `${120 + index * 50}ms`,
          }}
        />
      </span>
      <span className="text-right tabular-nums">{value}</span>
      <span className="hidden text-right tabular-nums sm:block">
        <Muted>{count ?? ''}</Muted>
      </span>
    </div>
    <p className="mt-1 text-muted">{hint}</p>
  </li>
)

/** A server by the name the session's tool schemas give it, where its tools only carry an id. */
type Servers = Map<string, string>

const Tool = ({ name, servers }: { name: string; servers: Servers }) => {
  const { tool, server } = toolName(name)
  return (
    <>
      <Mono>{tool}</Mono>
      {server && (
        <>
          {' '}
          <Muted>{truncate(servers.get(server) ?? server, 18)}</Muted>
        </>
      )}
    </>
  )
}

/** The tool results that weigh most: the first thing to look at when a window fills too fast. */
const Heaviest = ({ holds, servers }: { holds: WindowHolds; servers: Servers }) => {
  const t = useT()
  const when = useWhen()
  const words = t.session.holds
  return (
    <div className="mt-5 border-t border-line pt-4">
      <h3 className="font-semibold">{words.heaviest}</h3>
      <p className="mt-1 text-muted">{words.heaviestHint}</p>
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div>
          <p className="mb-1 text-[11px] tracking-wide text-faint uppercase">{words.byTool}</p>
          <ul>
            {holds.tools.map((tool) => (
              <li
                key={tool.name}
                className="flex items-baseline gap-3 border-b border-line-soft py-1.5 last:border-0"
              >
                <span className="min-w-0 flex-1 truncate">
                  <Tool name={tool.name} servers={servers} />
                </span>
                <span className="shrink-0">
                  <Muted>{words.times(tool.count)}</Muted>
                </span>
                <span className="w-14 shrink-0 text-right tabular-nums">{weighed(tool.chars)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="mb-1 text-[11px] tracking-wide text-faint uppercase">{words.single}</p>
          <ul>
            {holds.heaviest.map((one, index) => (
              <li
                key={index}
                className="flex items-baseline gap-3 border-b border-line-soft py-1.5 last:border-0"
              >
                <span className="min-w-0 flex-1 truncate" title={one.detail ?? undefined}>
                  <Tool name={one.name} servers={servers} />
                  {one.detail && (
                    <>
                      {' '}
                      <Mono>
                        <Muted>{one.detail}</Muted>
                      </Mono>
                    </>
                  )}
                </span>
                <Muted className="hidden shrink-0 sm:inline">{when(one.at)}</Muted>
                <span className="w-14 shrink-0 text-right tabular-nums">{weighed(one.chars)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

/**
 * What fills the window now, read from the top as the model reads it: the stack Claude Code
 * injects, then the conversation. The last row is what the measure holds and nothing could weigh.
 */
export const HoldsPanel = ({
  holds,
  measured,
  start,
  compacted,
  servers,
}: {
  holds: WindowHolds
  /** The window at the last request, and at the first: null where nothing was measured. */
  measured: number | null
  start: number | null
  /** Compacted since the last request: what is held now is no longer what was measured then. */
  compacted: boolean
  servers: Map<string, string>
}) => {
  const t = useT()
  const words = t.session.holds
  const rest = measured === null ? 0 : unweighed(measured, holds)
  const widest = Math.max(rest, ...holds.parts.map((part) => weigh(part.chars)), 1)

  return (
    <Panel className="p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="font-semibold">{words.title}</h2>
        {measured !== null && <Muted>{words.measured(exact(measured, t.locale))}</Muted>}
        {measured === null && compacted && <Muted>{words.compactedSince}</Muted>}
      </div>
      <p className="mt-1 max-w-3xl text-muted">{words.hint}</p>

      <ul className="mt-3">
        {holds.parts.map((part, index) => (
          <Row
            key={part.kind}
            label={words.parts[part.kind]}
            hint={
              part.kind === 'stack' && start !== null
                ? `${words.partHints.stack} ${words.stackMeasured(tokens(start))}`
                : words.partHints[part.kind]
            }
            share={weigh(part.chars) / widest}
            value={weighed(part.chars)}
            count={part.count > 1 ? words.times(part.count) : undefined}
            index={index}
          />
        ))}
        {rest > 0 && (
          <Row
            label={words.unweighed}
            hint={words.unweighedHint(holds.sealed, holds.images)}
            share={rest / widest}
            value={tokens(rest)}
            hollow
            index={holds.parts.length}
          />
        )}
      </ul>

      {holds.heaviest.length > 0 && <Heaviest holds={holds} servers={servers} />}
    </Panel>
  )
}
