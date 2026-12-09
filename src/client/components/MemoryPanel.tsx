import { useState } from 'react'
import { sessionPath } from '../../shared/routes'
import type { MemoryOrigin, MemoryReport } from '../../shared/types'
import { buildFixPrompt } from '../fixPrompt'
import { truncate, useWhen } from '../format'
import { serverText, useT } from '../i18n'
import { Disclosure } from './Disclosure'
import { FileView } from './FileView'
import { Modal } from './Modal'
import { PromptBlock } from './PromptBlock'
import { Badge, Button, Eyebrow, Link, Mono, Muted, Panel } from './ui'

/**
 * The repair, as a prompt. The page never writes, so the fix is handed to the tool that does:
 * what each problem means, then the exact text to paste into Claude Code, with every file and link
 * named so nothing has to be guessed at.
 */
const FixDialog = ({
  memory,
  cwd,
  open,
  onClose,
}: {
  memory: MemoryReport
  cwd: string | null
  open: boolean
  onClose: () => void
}) => {
  const t = useT()
  const prompt = buildFixPrompt(memory, t)
  const kinds = [...new Set(memory.issues.map((issue) => issue.kind))]

  return (
    <Modal open={open} onClose={onClose} title={t.fix.title}>
      <p className="text-muted">{t.fix.intro}</p>

      <Eyebrow>
        <span className="mt-5 block">{t.fix.how}</span>
      </Eyebrow>
      <ul className="space-y-1.5">
        {kinds.map((kind) => (
          <li key={kind} className="flex gap-2">
            <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-clay" aria-hidden />
            <span>
              <span className="font-medium">
                {memory.issues.filter((issue) => issue.kind === kind).length} ×{' '}
              </span>
              <span className="text-muted">{t.fix.kinds[kind]}</span>
            </span>
          </li>
        ))}
      </ul>

      <p className="mt-5">{t.fix.steps}</p>
      <pre className="mt-2 rounded-lg border border-line bg-code-bg px-3 py-2 font-mono text-[12px]">
        {cwd ? `cd ${cwd}\nclaude` : 'claude'}
      </pre>

      <div className="mt-5">
        <PromptBlock
          label={t.fix.promptLabel}
          text={prompt}
          copy={t.fix.copy}
          copied={t.fix.copied}
          folder={cwd}
        />
      </div>
    </Modal>
  )
}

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
  const [fixing, setFixing] = useState(false)

  if (!memory.root)
    return (
      <Panel className="p-4">
        <p>{t.memory.noFolder}</p>
        <p className="mt-1 text-muted">{t.memory.noFolderHint}</p>
      </Panel>
    )

  return (
    <div className="space-y-4">
      <Panel className="p-5">
        <Eyebrow>{t.memory.folder}</Eyebrow>
        <p>
          <Mono>{memory.root}</Mono>
        </p>
        <p className="mt-2 text-muted tabular-nums">
          {t.memory.summary(memory.files.length, Math.round(memory.chars / 4))}
        </p>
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
        {memory.index && <p className="mt-3 text-muted">{t.memory.indexExplain}</p>}
      </Panel>

      {memory.files.length > 0 && (
        <Panel className="p-5">
          <Eyebrow>{t.audit.title}</Eyebrow>
          <p className="mb-3 max-w-3xl text-muted">{t.audit.text}</p>
          <PromptBlock
            label={t.audit.label}
            text={t.audit.prompt(memory.root, memory.files.length, cwd)}
            copy={t.fix.copy}
            copied={t.fix.copied}
            rows={8}
            folder={cwd ?? memory.root}
          />
        </Panel>
      )}

      {memory.files.length > 0 && (
        <Panel className="p-5">
          <Eyebrow>{t.promote.title}</Eyebrow>
          <p className="mb-3 max-w-3xl text-muted">{t.promote.text}</p>
          <PromptBlock
            label={t.promote.label}
            text={t.promote.prompt(memory.root, memory.files.length, cwd)}
            copy={t.fix.copy}
            copied={t.fix.copied}
            rows={8}
            folder={cwd ?? memory.root}
          />
        </Panel>
      )}

      {memory.issues.length > 0 && (
        <Panel className="overflow-hidden border-warn-line bg-warn-bg">
          <div className="flex items-center justify-between gap-3 border-b border-warn-line px-4 py-2">
            <p className="font-medium">{t.memory.doNotAddUp(memory.issues.length)}</p>
            <Button primary onClick={() => setFixing(true)}>
              {t.fix.button}
            </Button>
          </div>
          <FixDialog memory={memory} cwd={cwd} open={fixing} onClose={() => setFixing(false)} />
          <ul>
            {memory.issues.map((issue, index) => (
              <li key={index} className="border-b border-warn-line px-4 py-2 last:border-0">
                <Mono>{issue.file}</Mono> <Muted>{t.memory.issues[issue.kind]}</Muted>{' '}
                <Mono>{serverText(t.memory.details, issue.detail)}</Mono>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel className="overflow-hidden">
        {memory.files.map((file) => (
          <Disclosure
            key={file.file}
            className="border-b border-line last:border-0"
            summary={() => (
              <span className="flex min-w-0 items-baseline gap-2">
                <Mono className="shrink-0">{file.name ?? file.file}</Mono>
                {file.kind && <Badge>{file.kind}</Badge>}
                <span className="min-w-0 flex-1 truncate">
                  <Muted>{file.description ?? truncate(file.body, 120)}</Muted>
                </span>
                <span className="shrink-0 tabular-nums">
                  <Muted>
                    ≈{Math.round(file.chars / 4)} {t.instructions.tok}
                  </Muted>
                </span>
              </span>
            )}
          >
            {() => (
              <>
                {file.origin && <Origin origin={file.origin} home={home} />}
                <FileView text={file.body} path={`${memory.root ?? ''}/${file.file}`} />
              </>
            )}
          </Disclosure>
        ))}
      </Panel>
    </div>
  )
}
