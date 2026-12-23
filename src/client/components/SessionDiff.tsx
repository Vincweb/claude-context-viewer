import { useState } from 'react'
import type { Layer } from '../../shared/types'
import { sessionPath } from '../../shared/routes'
import { tokens, truncate, weighed } from '../format'
import { useT } from '../i18n'
import { useProject, useSession } from '../queries'
import { diffLayers, previousSession, weigh, type LayerChange } from '../window'
import { Link, Mono, Muted, Panel } from './ui'

const signed = (value: number) => `${value > 0 ? '+' : '−'}${tokens(Math.abs(value))}`

const SHOWN = 6

const Names = ({ label, names }: { label: string; names: string[] }) =>
  names.length === 0 ? null : (
    <span className="block text-muted">
      {label}{' '}
      <Mono>
        {names.slice(0, SHOWN).join(', ')}
        {names.length > SHOWN && ` +${names.length - SHOWN}`}
      </Mono>
    </span>
  )

const Change = ({ change }: { change: LayerChange }) => {
  const t = useT()
  const delta = weigh(change.after) - weigh(change.before)
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 border-b border-line-soft py-2 last:border-0">
      <span className="min-w-0">
        <span className="font-medium">{t.session.layers[change.type] ?? change.label}</span>
        <Names label={t.session.diff.added} names={change.added} />
        <Names label={t.session.diff.removed} names={change.removed} />
        <Names label={t.session.diff.resized} names={change.resized} />
      </span>
      <span className="text-right tabular-nums">
        {delta === 0 ? <Muted>=</Muted> : signed(delta)}
        <span className="block text-muted">
          {weighed(change.before)} → {weighed(change.after)}
        </span>
      </span>
    </li>
  )
}

const Compared = ({
  home,
  slug,
  previous,
  layers,
}: {
  home: string
  slug: string
  previous: string
  layers: Layer[]
}) => {
  const t = useT()
  const words = t.session.diff
  const { data, isPending, error } = useSession(home, slug, previous)
  if (isPending) return <p className="mt-3 text-muted">{words.loading}</p>
  if (error) return <p className="mt-3 text-muted">{error.message}</p>

  const changes = diffLayers((data.current ?? data).layers, layers)
  const total = changes.reduce((sum, one) => sum + weigh(one.after) - weigh(one.before), 0)
  const title = data.session.title ?? truncate(data.session.firstPrompt ?? previous, 70)
  return (
    <>
      <p className="mt-3">
        {changes.length === 0 ? words.same : words.total(total === 0 ? '±0' : signed(total))}{' '}
        <Muted>
          — {words.previous}: <Link to={sessionPath(home, slug, previous)}>{title}</Link>
        </Muted>
      </p>
      {changes.length > 0 && (
        <ul className="mt-2">
          {changes.map((change) => (
            <Change key={change.type} change={change} />
          ))}
        </ul>
      )}
    </>
  )
}

/**
 * What changed in the injected stack since the project's previous session: a skill added, a tool
 * schema that grew, a rule gone. Read only when opened, since it means reading a second session.
 */
export const SessionDiff = ({
  home,
  slug,
  id,
  layers,
}: {
  home: string
  slug: string
  id: string
  layers: Layer[]
}) => {
  const t = useT()
  const words = t.session.diff
  const [open, setOpen] = useState(false)
  const project = useProject(home, slug, open)
  const previous = previousSession(project.data?.sessions ?? [], id)

  return (
    <Panel className="p-5">
      <details onToggle={(event) => setOpen(event.currentTarget.open)}>
        <summary className="cursor-pointer font-semibold transition-colors hover:text-clay">
          {words.title}
        </summary>
        <p className="mt-1 text-muted">{words.hint}</p>
        {open && project.isPending && <p className="mt-3 text-muted">{words.loading}</p>}
        {open && project.data && !previous && <p className="mt-3 text-muted">{words.first}</p>}
        {open && previous && (
          <Compared home={home} slug={slug} previous={previous.id} layers={layers} />
        )}
      </details>
    </Panel>
  )
}
