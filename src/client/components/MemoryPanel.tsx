import { useState } from 'react'
import { sessionPath } from '../../shared/routes'
import type { MemoryFile, MemoryIssue, MemoryOrigin, MemoryReport } from '../../shared/types'
import { truncate, useWhen, weighed } from '../format'
import { serverText, useT } from '../i18n'
import { issuesByFile, keeps, kindsOf, type MemoryChip } from '../memory'
import { Disclosure } from './Disclosure'
import { FileView } from './FileView'
import { FixDialog, PromptDialog } from './MemoryDialogs'
import { Badge, Button, Chip, Eyebrow, Link, Mono, Muted, Panel } from './ui'

type MemoryIndex = NonNullable<MemoryReport['index']>

/**
 * How close `MEMORY.md` is to the cap on what a session is given, and — once past it — the part
 * that never arrives. Past the cap the file still looks fine on disk, which is why it is shown.
 */
const IndexGauge = ({ index }: { index: MemoryIndex }) => {
  const t = useT()
  const kb = (index.bytes / 1000).toFixed(1)
  const share = Math.max(index.lines / 200, index.bytes / 25_000)
  const tail = index.content.split('\n').slice(index.loadedLines).join('\n').trim()
  return (
    <div className="mt-3">
      <p className="tabular-nums">
        <Muted>{t.memory.indexGauge(index.lines, kb)}</Muted>
      </p>
      <div className="mt-1 h-1.5 max-w-md overflow-hidden rounded-full bg-line" aria-hidden>
        <div
          className={
            share >= 1
              ? 'h-full bg-clay'
              : share >= 0.75
                ? 'h-full bg-warn-line'
                : 'h-full bg-faint'
          }
          style={{ width: `${Math.min(share, 1) * 100}%` }}
        />
      </div>
      {index.cutBy && (
        <>
          <p className="mt-2 font-medium">{t.memory.indexCut(index.loadedLines, index.lines)}</p>
          {tail && (
            <Panel className="mt-2 overflow-hidden border-warn-line bg-warn-bg">
              <Disclosure
                summary={() => (
                  <Muted>{t.memory.indexCutPart(index.lines - index.loadedLines)}</Muted>
                )}
              >
                {() => <FileView text={tail} path="MEMORY.md" />}
              </Disclosure>
            </Panel>
          )}
        </>
      )}
    </div>
  )
}

/**
 * Which session last wrote this memory, and from where: a memory owned by a checkout is often
 * written from one of its worktrees, and outlives it. Links to the session while it is on disk.
 */
const Origin = ({ origin, home }: { origin: MemoryOrigin; home: string }) => {
  const t = useT()
  const when = useWhen()
  const place = origin.cwd ? (origin.cwd.split('/').pop() ?? origin.cwd) : null
  return (
    <p className="border-b border-line-soft px-4 py-2 text-[12px]">
      <Muted>{t.memory.origin.written(origin.modified ? when(origin.modified) : null)} </Muted>
      {origin.slug ? (
        <Link to={sessionPath(home, origin.slug, origin.sessionId)}>
          {origin.title ? truncate(origin.title, 70) : origin.sessionId.slice(0, 8)}
        </Link>
      ) : (
        <Muted>{t.memory.origin.gone(origin.sessionId.slice(0, 8))}</Muted>
      )}
      {place && (
        <>
          {' '}
          <Muted>{t.memory.origin.from}</Muted> <Mono>{place}</Mono>{' '}
          {origin.isWorktree && <Badge>{t.ui.worktree}</Badge>}{' '}
          {!origin.cwdExists && (
            <Badge tone="warn">
              {origin.isWorktree ? t.projects.worktreeGone : t.projects.folderGone}
            </Badge>
          )}
        </>
      )}
    </p>
  )
}

/** What does not add up about one file, said on its own row: no list to match against by eye. */
const Problems = ({ issues }: { issues: MemoryIssue[] }) => {
  const t = useT()
  return (
    <>
      {issues.map((issue, index) => (
        <span key={index} className="mt-0.5 flex items-baseline gap-2 text-[12px]">
          <span aria-hidden className="h-1.5 w-1.5 shrink-0 -translate-y-px rounded-full bg-clay" />
          <span className="min-w-0">
            {t.memory.issues[issue.kind]}
            {/* An orphan's detail only repeats the sentence: there is no line to quote. */}
            {issue.kind !== 'orphan' && (
              <>
                {' '}
                <Mono>{serverText(t.memory.details, issue.detail)}</Mono>
              </>
            )}
          </span>
        </span>
      ))}
    </>
  )
}

/** One line of the list: what the file is called, its type, what it is for, what it weighs. */
const Heading = ({
  name,
  badge,
  about,
  chars,
  issues,
}: {
  name: string
  badge: string | null
  about: string
  chars: number
  issues: MemoryIssue[]
}) => {
  const t = useT()
  return (
    <span className="block min-w-0">
      <span className="flex min-w-0 items-baseline gap-2">
        <Mono className="shrink-0">{name}</Mono>
        {badge && <Badge>{badge}</Badge>}
        <span className="min-w-0 flex-1 truncate">
          <Muted>{about}</Muted>
        </span>
        <span className="shrink-0 tabular-nums">
          <Muted>
            {weighed(chars)} {t.instructions.tok}
          </Muted>
        </span>
      </span>
      <Problems issues={issues} />
    </span>
  )
}

type Dialog = 'fix' | 'audit' | 'promote' | null

/** The folder, what it costs, how close the index is to its cap, and the three prompts. */
const Summary = ({ memory, cwd }: { memory: MemoryReport; cwd: string | null }) => {
  const t = useT()
  const [dialog, setDialog] = useState<Dialog>(null)
  const close = () => setDialog(null)
  const root = memory.root ?? ''
  const folder = cwd ?? root
  return (
    <Panel className="p-5">
      <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1 basis-72">
          <Eyebrow>{t.memory.folder}</Eyebrow>
          <p>
            <Mono className="[overflow-wrap:anywhere]">{root}</Mono>
          </p>
          <p className="mt-2 text-muted tabular-nums">
            {t.memory.summary(memory.files.length, Math.round(memory.chars / 4))}
          </p>
        </div>
        {memory.files.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {memory.issues.length > 0 && (
              <Button primary onClick={() => setDialog('fix')}>
                {t.fix.button} · {memory.issues.length}
              </Button>
            )}
            <Button onClick={() => setDialog('audit')}>{t.audit.button}</Button>
            <Button onClick={() => setDialog('promote')}>{t.promote.button}</Button>
          </div>
        )}
      </div>
      {memory.index && memory.index.entries > 0 && (
        <p className="mt-1 tabular-nums">
          {t.memory.indexCost(
            Math.round(memory.index.loadedChars / 4),
            memory.index.entries,
            Math.round(memory.index.chars / 4 / memory.index.entries),
          )}
        </p>
      )}
      {memory.index && <IndexGauge index={memory.index} />}
      {memory.sharedWith && (
        <p className="mt-3 text-muted">
          {t.memory.sharedBefore}
          <Mono>{memory.sharedWith}</Mono>
          {t.memory.sharedAfter}
        </p>
      )}
      {memory.index && <p className="mt-3 max-w-3xl text-muted">{t.memory.indexExplain}</p>}

      <FixDialog memory={memory} cwd={cwd} open={dialog === 'fix'} onClose={close} />
      <PromptDialog
        title={t.audit.title}
        text={t.audit.text}
        label={t.audit.label}
        prompt={t.audit.prompt(root, memory.files.length, cwd)}
        folder={folder}
        open={dialog === 'audit'}
        onClose={close}
      />
      <PromptDialog
        title={t.promote.title}
        text={t.promote.text}
        label={t.promote.label}
        prompt={t.promote.prompt(root, memory.files.length, cwd)}
        folder={folder}
        open={dialog === 'promote'}
        onClose={close}
      />
    </Panel>
  )
}

const FileRow = ({
  file,
  issues,
  root,
  home,
}: {
  file: MemoryFile
  issues: MemoryIssue[]
  root: string
  home: string
}) => (
  <Disclosure
    className="border-b border-line last:border-0"
    summary={() => (
      <Heading
        name={file.name ?? file.file}
        badge={file.kind}
        about={file.description ?? truncate(file.body, 120)}
        chars={file.chars}
        issues={issues}
      />
    )}
  >
    {() => (
      <>
        {file.origin && <Origin origin={file.origin} home={home} />}
        <FileView text={file.body} path={`${root}/${file.file}`} />
      </>
    )}
  </Disclosure>
)

export const MemoryPanel = ({
  memory,
  cwd,
  home,
}: {
  memory: MemoryReport
  cwd: string | null
  home: string
}) => {
  const t = useT()
  const [chip, setChip] = useState<MemoryChip>('all')

  if (!memory.root)
    return (
      <Panel className="p-4">
        <p>{t.memory.noFolder}</p>
        <p className="mt-1 text-muted">{t.memory.noFolderHint}</p>
      </Panel>
    )

  const { byFile, index: indexIssues } = issuesByFile(memory)
  const files = memory.files.filter((file) => keeps(chip, file, byFile))
  // The index is a file of the folder like the others, and the one loaded every time: it leads
  // the list, unless the list is narrowed to a type it does not have.
  const showIndex = memory.index && (chip === 'all' || (chip === 'fix' && indexIssues.length > 0))
  const toFix = byFile.size + (indexIssues.length > 0 ? 1 : 0)

  return (
    <div className="space-y-4">
      <Summary memory={memory} cwd={cwd} />

      {memory.files.length > 0 && (
        <div role="group" aria-label={t.memory.chipsAria} className="flex flex-wrap gap-1">
          <Chip
            label={t.memory.chips.all}
            count={memory.files.length}
            pressed={chip === 'all'}
            onPress={() => setChip('all')}
          />
          {kindsOf(memory.files).map(({ kind, count }) => (
            <Chip
              key={kind}
              label={kind || t.memory.chips.untyped}
              count={count}
              pressed={chip === `kind:${kind}`}
              onPress={() => setChip(`kind:${kind}`)}
            />
          ))}
          {toFix > 0 && (
            <Chip
              label={t.memory.chips.fix}
              count={toFix}
              pressed={chip === 'fix'}
              onPress={() => setChip('fix')}
            />
          )}
        </div>
      )}

      <Panel className="overflow-hidden">
        {showIndex && memory.index && (
          <Disclosure
            className="border-b border-line last:border-0"
            summary={() => (
              <Heading
                name="MEMORY.md"
                badge={t.memory.indexBadge}
                about={t.memory.indexAbout(memory.index?.entries ?? 0)}
                chars={memory.index?.loadedChars ?? 0}
                issues={indexIssues}
              />
            )}
          >
            {() => (
              <FileView text={memory.index?.content ?? ''} path={`${memory.root}/MEMORY.md`} />
            )}
          </Disclosure>
        )}
        {files.map((file) => (
          <FileRow
            key={file.file}
            file={file}
            issues={byFile.get(file.file) ?? []}
            root={memory.root ?? ''}
            home={home}
          />
        ))}
        {files.length === 0 && !showIndex && (
          <p className="px-4 py-6 text-center text-muted">{t.memory.nothing}</p>
        )}
      </Panel>
    </div>
  )
}
