import type { ReactNode } from 'react'
import { projectPath } from '../../shared/routes'
import type { ProjectSummary } from '../../shared/types'
import { cx } from '../cx'
import { bytes, tokens, useWhen } from '../format'
import { useT } from '../i18n'
import type { Row } from '../projects'
import { Badge, Link, Mono, Muted } from './ui'

/**
 * One figure in a project's row. A cell above `sm`; below it, a line carrying the column's own
 * heading, since the heading row is gone and a bare number would say nothing.
 */
const Figure = ({
  label,
  children,
  last = false,
}: {
  label: string
  children: ReactNode
  last?: boolean
}) => (
  <td
    className={cx(
      'flex items-baseline justify-between gap-3 px-4 py-0.5 whitespace-nowrap tabular-nums sm:table-cell sm:py-2.5',
      last && 'pb-2.5',
    )}
  >
    <span className="text-muted sm:hidden">{label}</span>
    <span>{children}</span>
  </td>
)

/**
 * The branch, drawn rather than spelled: one rule down the left of the worktrees under a
 * checkout, stopping at the last of them, and a tick across to each name. A glyph per row would
 * leave the rule in pieces, since a row is two lines tall and a character is one.
 */
const Branch = ({ last }: { last: boolean }) => (
  <>
    <span
      aria-hidden
      className={cx(
        'absolute top-0 left-6 w-px bg-line',
        // A pixel past the cell, or the row's own border cuts the rule.
        last ? 'h-[19px]' : '-bottom-px',
      )}
    />
    <span aria-hidden className="absolute top-[19px] left-6 h-px w-3 bg-line" />
  </>
)

const Badges = ({ project, tie }: { project: ProjectSummary; tie: boolean }) => {
  const t = useT()
  return (
    <>
      {tie && project.isWorktree && <Badge>{t.ui.worktree}</Badge>}
      {project.isTransient && <Badge>{t.projects.temporary}</Badge>}
      {project.sessions === 0 && project.memoryFiles > 0 && <Badge>{t.projects.memoryOnly}</Badge>}
      {/* Its sessions are still here, but the folder they ran in is not: a worktree removed
          after its branch merged, or a repository moved. */}
      {project.cwd && !project.cwdExists && (
        <Badge tone="warn">
          {project.isWorktree ? t.projects.worktreeGone : t.projects.folderGone}
        </Badge>
      )}
    </>
  )
}

/** The worktrees of a checkout, folded into one line that says what they hold and opens them. */
const Fold = ({ row, onToggle }: { row: Row; onToggle?: (slug: string) => void }) => {
  const t = useT()
  const when = useWhen()
  return (
    <button
      type="button"
      onClick={() => onToggle?.(row.slug)}
      aria-expanded={row.open}
      // Held open while the list is narrowed: folding would hide what was asked for.
      disabled={!onToggle}
      className="mt-1 flex items-baseline gap-1.5 rounded-md text-[12px] text-muted transition-colors enabled:hover:text-clay"
    >
      <span
        aria-hidden
        className={cx('inline-block transition-transform', row.open && 'rotate-90')}
      >
        ▸
      </span>
      <span>
        {t.projects.worktrees(row.worktrees)}
        {!row.open && (
          <>
            {' · '}
            {t.projects.worktreesHold(row.inside.sessions)}
            {row.inside.lastActive && ` · ${when(row.inside.lastActive)}`}
          </>
        )}
      </span>
    </button>
  )
}

const ProjectRow = ({
  row,
  home,
  index,
  onToggle,
  rowRef,
}: {
  row: Row
  home: string
  index: number
  onToggle?: (slug: string) => void
  rowRef: (element: HTMLTableRowElement | null) => void
}) => {
  const t = useT()
  const when = useWhen()
  const { project, tie } = row
  return (
    <tr
      ref={rowRef}
      // A soft rule, repeated down a long table: `line` would read as a grid drawn over the rows
      // rather than as the gap between them. What groups a checkout with its worktrees is the
      // branch on the left, not a heavier rule.
      className="animate-rise block border-b border-line-soft last:border-0 hover:bg-code-bg sm:table-row"
      style={{ animationDelay: `${Math.min(index, 10) * 30}ms` }}
    >
      <td
        // `max-w-0` is what lets the name and the path ellipsize in a table cell, and exactly
        // what crushes them to nothing once the row is a block.
        className={cx(
          'relative block pt-2.5 pr-4 sm:table-cell sm:max-w-0 sm:py-2.5',
          tie ? 'pl-11' : 'pl-4',
        )}
      >
        {tie && <Branch last={row.last} />}
        <span className="flex min-w-0 items-baseline gap-2">
          <Link
            to={projectPath(home, project.slug)}
            // `flex-1` gives it a basis of zero, so it takes what is left rather than its own
            // content width; without it the badge beside a long name is pushed past the edge of
            // a narrow screen.
            className="min-w-0 flex-1 truncate font-medium"
          >
            {project.label}
          </Link>
          <Badges project={project} tie={tie} />
        </span>
        <span
          className="block truncate"
          title={project.cwdInferred ? t.projects.inferredPath : undefined}
        >
          <Mono>
            <Muted>{project.cwd ?? project.slug}</Muted>
          </Mono>
        </span>
        {row.worktrees > 0 && <Fold row={row} onToggle={onToggle} />}
      </td>
      <Figure label={t.projects.columns.sessions}>{project.sessions}</Figure>
      <Figure label={t.projects.columns.memory}>
        {project.memoryFiles > 0 ? project.memoryFiles : <Muted>—</Muted>}
      </Figure>
      <Figure label={t.projects.columns.start}>
        {project.start === null ? <Muted>—</Muted> : tokens(project.start)}
      </Figure>
      <Figure label={t.projects.columns.transcripts}>
        <Muted>{bytes(project.bytes)}</Muted>
      </Figure>
      <Figure label={t.projects.columns.lastActive} last>
        <Muted>{when(project.lastActive)}</Muted>
      </Figure>
    </tr>
  )
}

/**
 * The projects, a checkout above the worktrees made from it. A six-column table has nowhere to go
 * on a phone, so below `sm` every part of it is told to be a block: the head disappears and each
 * row becomes the project, then its figures as labelled lines. Above `sm` it is a table again,
 * and scrolls if it must.
 */
export const ProjectsTable = ({
  rows,
  home,
  onToggle,
  rowRef,
}: {
  rows: Row[]
  home: string
  /** Left out while every group is held open. */
  onToggle?: (slug: string) => void
  rowRef: (slug: string) => (element: HTMLTableRowElement | null) => void
}) => {
  const t = useT()
  const columns = t.projects.columns
  return (
    // Sideways only: `overflow-x: auto` alone turns vertical overflow into a second scrollbar
    // beside the page's own whenever a row is a pixel taller than it fits.
    <div className="sm:overflow-x-auto sm:overflow-y-hidden">
      <table className="block w-full border-collapse sm:table">
        <thead className="hidden sm:table-header-group">
          <tr className="border-b border-line-soft text-left text-faint">
            <th className="w-[42%] px-4 py-2.5 font-medium">{columns.project}</th>
            <th className="px-4 py-2.5 font-medium">{columns.sessions}</th>
            <th className="px-4 py-2.5 font-medium">{columns.memory}</th>
            <th className="px-4 py-2.5 font-medium">
              <abbr title={t.projects.startHint} className="cursor-help no-underline">
                {columns.start}
              </abbr>
            </th>
            <th className="px-4 py-2.5 font-medium">{columns.transcripts}</th>
            <th className="px-4 py-2.5 font-medium">{columns.lastActive}</th>
          </tr>
        </thead>
        <tbody className="block sm:table-row-group">
          {rows.map((row, index) => (
            <ProjectRow
              key={row.slug}
              row={row}
              home={home}
              index={index}
              onToggle={onToggle}
              rowRef={rowRef(row.slug)}
            />
          ))}
        </tbody>
      </table>
    </div>
  )
}
