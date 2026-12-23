import { useState } from 'react'
import type { SessionPayload } from '../../shared/types'
import { projectPath } from '../../shared/routes'
import { cx } from '../cx'
import { bytes, tokens, truncate, useWhen } from '../format'
import { GROUPS } from '../groups'
import { useT } from '../i18n'
import { useSession } from '../queries'
import { useDocumentTitle } from '../title'
import { serverNames } from '../window'
import { ApiPanel } from './ApiPanel'
import { HoldsPanel } from './HoldsPanel'
import { LayerList } from './LayerList'
import { SessionDiff } from './SessionDiff'
import { StackedBar } from './StackedBar'
import {
  BackLink,
  Badge,
  Eyebrow,
  Failed,
  Link,
  Loading,
  Mono,
  Muted,
  Panel,
  Rise,
  Stat,
} from './ui'
import { WindowPanel } from './WindowPanel'

/** Where a session ran and what started it: said once, in the header, in a word or two each. */
const Badges = ({ home, data }: { home: string; data: SessionPayload }) => {
  const t = useT()
  const words = t.session.badges
  const { origin, entrypoint, subagents } = data.session
  // Anything driven through the SDK has no window of its own to type in.
  const client = entrypoint?.startsWith('sdk') ? 'headless' : entrypoint
  return (
    <>
      {data.isWorktree && <Badge>{t.ui.worktree}</Badge>}
      {origin && <Badge tone="accent">{words[origin]}</Badge>}
      {client && <Badge>{words.entrypoints[client] ?? client}</Badge>}
      {data.window?.model && (
        <Badge>
          <Mono className="!text-[11px]">{data.window.model}</Mono>
        </Badge>
      )}
      {subagents > 0 && (
        <Link to={projectPath(home, data.slug, 'files')} title={words.subagentsHint}>
          {words.subagents(subagents)}
        </Link>
      )}
    </>
  )
}

/** What the session was for, where it ran, and the few facts that place it. */
const Title = ({ home, data }: { home: string; data: SessionPayload }) => {
  const t = useT()
  const when = useWhen()
  const { slug } = data
  const id = data.session.id
  return (
    <section className="mb-5 flex items-start gap-3">
      <span className="mt-1">
        <BackLink to={projectPath(home, slug, 'sessions')} label={t.ui.backToProject} />
      </span>
      <div className="min-w-0">
        <h1 className="font-serif text-[24px] leading-snug tracking-tight [overflow-wrap:anywhere]">
          {data.session.title ?? truncate(data.session.firstPrompt ?? id, 110)}
        </h1>
        <p className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <Mono className="[overflow-wrap:anywhere]">
            <Muted>{data.cwd ?? slug}</Muted>
          </Mono>
          <Muted>{data.session.gitBranch ?? '—'}</Muted>
          <Muted>{when(data.session.lastActive)}</Muted>
          <Muted>{bytes(data.session.bytes)}</Muted>
        </p>
        <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
          <Badges home={home} data={data} />
        </p>
      </div>
    </section>
  )
}

export const SessionView = ({ home, slug, id }: { home: string; slug: string; id: string }) => {
  const t = useT()
  const { data, error, isPending } = useSession(home, slug, id)
  // A compacted session is two answers: what is in context now, and everything it ever loaded.
  // The first is the prompt stack the stats are named for, so it is the one shown first.
  const [scope, setScope] = useState<'current' | 'whole'>('current')
  const named = data?.session.title ?? data?.session.firstPrompt
  useDocumentTitle(named ? truncate(named, 60) : null, t.titles.session)

  if (isPending) return <Loading what={t.session.loading} />
  if (error) return <Failed error={error} />

  const shown = scope === 'current' && data.current ? data.current : data
  // A session that stopped on a compaction: its last measure is of a window that is gone.
  const compacted = data.window?.drops.at(-1)?.after === null
  // The prompt stack and what the work itself dragged in are two different claims, and lumping
  // them together would let a session that read a lot of files look like a heavy prompt. No timing
  // is implied either way: a nested CLAUDE.md is part of the stack but arrives mid-session.
  const startup = shown.layers
    .filter((layer) => layer.group !== 'runtime')
    .reduce((sum, layer) => sum + layer.tokens, 0)

  return (
    <>
      <Rise>
        <Title home={home} data={data} />
      </Rise>

      <div className="space-y-6">
        <Rise index={1}>
          <WindowPanel window={data.window} />
        </Rise>
        <Rise index={2}>
          <HoldsPanel
            holds={data.holds}
            measured={compacted ? null : (data.window?.now ?? null)}
            start={data.window?.start ?? null}
            compacted={compacted}
            servers={serverNames(data.layers)}
          />
        </Rise>

        <Rise index={3}>
          <Panel className="p-5">
            <h2 className="mb-4 font-semibold">{t.session.stackTitle}</h2>
            {data.current && (
              <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line pb-4">
                <div
                  role="group"
                  aria-label={t.session.scope}
                  className="flex shrink-0 rounded-full border border-line bg-panel p-0.5"
                >
                  {(['current', 'whole'] as const).map((one) => (
                    <button
                      key={one}
                      type="button"
                      aria-pressed={scope === one}
                      onClick={() => setScope(one)}
                      className={cx(
                        'rounded-full px-3 py-0.5 font-medium transition-colors',
                        scope === one ? 'bg-text text-bg' : 'text-muted hover:text-text',
                      )}
                    >
                      {t.session.scopes[one]}
                    </button>
                  ))}
                </div>
                <span className="min-w-60 flex-1">
                  <Muted>{t.session.compacted(data.compactions.length)}</Muted>
                </span>
              </div>
            )}

            <div className="mb-5 flex flex-wrap gap-x-10 gap-y-4">
              <Stat value={`≈${tokens(startup)}`} label={t.session.statStack} />
              <Stat value={`≈${tokens(shown.tokens - startup)}`} label={t.session.statRuntime} />
              <Stat value={shown.layers.length} label={t.session.statLayers} />
              <Stat
                value={`${data.messages.user} / ${data.messages.assistant}`}
                label={t.session.statMessages}
              />
            </div>

            <StackedBar layers={shown.layers} total={shown.tokens} />

            <p className="mt-5 border-t border-line pt-3 text-muted">
              {t.session.lowerBound}
              {data.memoryRoot && (
                <>
                  {' '}
                  {t.session.memoryFrom}
                  <Mono className="[overflow-wrap:anywhere]">{data.memoryRoot}</Mono>
                  {data.isWorktree && t.session.worktreeShared}
                </>
              )}
            </p>
          </Panel>
        </Rise>

        <LayerList key={scope} layers={shown.layers} />

        <Rise index={3 + GROUPS.length}>
          <SessionDiff home={home} slug={slug} id={id} layers={(data.current ?? data).layers} />
        </Rise>
        {data.api && (
          <Rise index={4 + GROUPS.length}>
            <ApiPanel api={data.api} />
          </Rise>
        )}
      </div>

      <p className="mt-7">
        <Eyebrow>{t.session.sessionId(id)}</Eyebrow>
        <Link to={projectPath(home, slug, 'sessions')}>{t.session.allSessions}</Link>
      </p>
    </>
  )
}
