import { useState } from 'react'
import { projectPath, projectsPath } from '../../shared/routes'
import type { CleanupFinding } from '../../shared/types'
import { bytes, useWhen } from '../format'
import { useT } from '../i18n'
import { useCleanup } from '../queries'
import { PromptBlock } from './PromptBlock'
import { BackLink, Badge, Eyebrow, Failed, Link, Loading, Mono, Muted, Panel, Rise } from './ui'

const ORDER: CleanupFinding['kind'][] = [
  'worktree-gone',
  'stale-worktree',
  'moved',
  'duplicate-memory',
  'folder-gone',
  'empty',
]

/** One finding is one slug and one kind: a folder can be both gone and a duplicate. */
const keyOf = (finding: CleanupFinding) => `${finding.kind}:${finding.slug}`

/** Today as the trash folder is named, so one run's leftovers sit together. */
const today = () => new Date().toISOString().slice(0, 10)

/**
 * What in a Claude folder is probably no longer needed, grouped by why, each with a box to keep
 * it out of the prompt below. The page itself changes nothing: the prompt does the work, in a
 * Claude Code session the person watches, and moves things to the trash rather than deleting.
 */
export const CleanupView = ({ home }: { home: string }) => {
  const t = useT()
  const when = useWhen()
  const { data, error, isPending } = useCleanup(home)
  const [skipped, setSkipped] = useState<Set<string>>(new Set())

  if (isPending) return <Loading what={t.cleanup.loading} />
  if (error) return <Failed error={error} />

  const chosen = data.findings.filter((finding) => !skipped.has(keyOf(finding)))
  const toggle = (key: string) =>
    setSkipped((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  return (
    <>
      <Rise>
        <section className="mb-8">
          <div className="flex items-center gap-3">
            <BackLink to={projectsPath(home)} label={t.ui.backToProjects} />
            <h1 className="font-serif text-[28px] leading-tight tracking-tight">
              {t.cleanup.title}
            </h1>
          </div>
          <p className="mt-2 max-w-2xl text-muted">{t.cleanup.intro}</p>
        </section>
      </Rise>

      {data.memory.length > 0 && (
        <Rise>
          <section className="mb-6">
            <Eyebrow>
              {t.cleanup.memoryTitle} · {data.memory.length}
            </Eyebrow>
            <p className="mb-2 text-muted">{t.cleanup.memoryText}</p>
            <Panel className="overflow-hidden">
              {data.memory.map((entry) => (
                <div
                  key={entry.slug}
                  className="flex items-start gap-3 border-b border-line-soft px-4 py-2.5 last:border-0"
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <Link
                        to={projectPath(home, entry.slug, 'memory')}
                        className="truncate font-medium"
                      >
                        {entry.label}
                      </Link>
                      <Badge>{t.cleanup.memoryIssues(entry.total)}</Badge>
                    </span>
                    <span className="block text-[12px]">
                      <Muted>
                        {Object.entries(entry.issues)
                          .map(
                            ([kind, count]) =>
                              `${count} ${t.cleanup.memoryKinds[kind as keyof typeof t.cleanup.memoryKinds]}`,
                          )
                          .join(' · ')}
                      </Muted>
                    </span>
                  </span>
                  <Link
                    to={projectPath(home, entry.slug, 'memory')}
                    className="shrink-0 text-[12px]"
                  >
                    {t.cleanup.memoryOpen} →
                  </Link>
                </div>
              ))}
            </Panel>
          </section>
        </Rise>
      )}

      {data.findings.length === 0 ? (
        <Panel className="p-5">
          <Muted>{t.cleanup.none}</Muted>
        </Panel>
      ) : (
        <div className="space-y-6">
          {ORDER.map((kind) => {
            const group = data.findings.filter((finding) => finding.kind === kind)
            if (group.length === 0) return null
            return (
              <Rise key={kind}>
                <section>
                  <Eyebrow>
                    {t.cleanup.kinds[kind].title} · {group.length}
                  </Eyebrow>
                  <p className="mb-2 text-muted">{t.cleanup.kinds[kind].text}</p>
                  <Panel className="overflow-hidden">
                    {group.map((finding) => {
                      const key = keyOf(finding)
                      return (
                        <label
                          key={key}
                          className="flex cursor-pointer items-start gap-3 border-b border-line-soft px-4 py-2.5 last:border-0 hover:bg-code-bg"
                        >
                          <input
                            type="checkbox"
                            className="mt-1"
                            checked={!skipped.has(key)}
                            onChange={() => toggle(key)}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2">
                              <Link
                                to={projectPath(home, finding.slug)}
                                className="truncate font-medium"
                              >
                                {finding.label}
                              </Link>
                              {finding.memoryFiles > 0 && (
                                <Badge>
                                  {t.projects.columns.memory} · {finding.memoryFiles}
                                </Badge>
                              )}
                            </span>
                            <span className="block truncate">
                              <Mono>
                                <Muted>{finding.cwd ?? finding.slug}</Muted>
                              </Mono>
                            </span>
                            {finding.target && (
                              <span className="block truncate text-[12px]">
                                <Muted>{t.cleanup.to} </Muted>
                                <Link to={projectPath(home, finding.target.slug)}>
                                  <Mono>{finding.target.cwd ?? finding.target.slug}</Mono>
                                </Link>
                              </span>
                            )}
                            {finding.shared.length > 0 && (
                              <span className="block truncate text-[12px]">
                                <Muted>{t.cleanup.shared(finding.shared)}</Muted>
                              </span>
                            )}
                          </span>
                          <span className="shrink-0 text-right text-[12px] tabular-nums">
                            <Muted>
                              {finding.sessions} {t.projects.columns.sessions.toLowerCase()} ·{' '}
                              {bytes(finding.bytes)}
                              <br />
                              {when(finding.lastActive)}
                            </Muted>
                          </span>
                        </label>
                      )
                    })}
                  </Panel>
                </section>
              </Rise>
            )
          })}

          <Rise>
            <section>
              <Eyebrow>{t.cleanup.selected(chosen.length)}</Eyebrow>
              {chosen.length > 0 && (
                <>
                  <p className="mb-2 text-muted">{t.cleanup.steps}</p>
                  <PromptBlock
                    label={t.cleanup.promptLabel}
                    text={t.cleanup.prompt(home, chosen, today())}
                    folder={home.replace(/\/[^/]+\/?$/, '') || home}
                    copy={t.cleanup.copy}
                    copied={t.cleanup.copied}
                  />
                </>
              )}
            </section>
          </Rise>
        </div>
      )}
    </>
  )
}
