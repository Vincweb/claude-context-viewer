import { useState } from 'react'
import { WELCOME_PATH } from '../../shared/routes'
import { useT } from '../i18n'
import { useLiveRows } from '../live'
import {
  groupProjects,
  matches,
  narrowed,
  needsLook,
  rowsOf,
  type ProjectChip,
  type Filter,
} from '../projects'
import { useLookFirst, useProjects } from '../queries'
import type { Watch } from '../watch'
import { LookFirst } from './LookFirst'
import { Modal } from './Modal'
import { PauseButton } from './PauseButton'
import { ProjectsDiagram } from './ProjectsDiagram'
import { ProjectsTable } from './ProjectsTable'
import { UpdateButton } from './UpdateButton'
import { BackLink, Chip, Failed, Loading, Panel, Rise } from './ui'

const CHIPS: ProjectChip[] = ['all', 'memory', 'look']

export const ProjectsView = ({ home, watch }: { home: string; watch: Watch }) => {
  const t = useT()
  const { data, error, isPending } = useProjects(home)
  const found = useLookFirst(home).data
  const [query, setQuery] = useState('')
  const [chip, setChip] = useState<ProjectChip>('all')
  // Hidden by default: anything driving the CLI headlessly gets a throwaway directory per run,
  // and on a machine that does it those outnumber the real repositories.
  const [showTransient, setShowTransient] = useState(false)
  // Folded by default: a checkout with a dozen worktrees is one line until it is asked about.
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set())
  const [explaining, setExplaining] = useState(false)

  const base: Filter = {
    needle: query.trim().toLowerCase(),
    chip: 'all',
    transient: showTransient,
    look: needsLook(found),
  }
  const projects = data?.projects ?? []
  const counts = Object.fromEntries(
    CHIPS.map((one) => [one, projects.filter((p) => matches(p, { ...base, chip: one })).length]),
  )
  const filter = { ...base, chip }
  const everything = narrowed(filter)
  const rows = rowsOf(
    groupProjects(projects.filter((project) => matches(project, filter))),
    // Narrowed down, nothing stays folded: what was asked for must not hide under a checkout.
    (slug) => everything || opened.has(slug),
  )

  // Called before the early returns, so the hook order never changes between renders.
  const rowRef = useLiveRows(rows.map((row) => row.slug))

  if (isPending) return <Loading what={t.projects.loading} />
  if (error) return <Failed error={error} />

  const transient = projects.filter((project) => project.isTransient).length
  const toggle = (slug: string) =>
    setOpened((was) => {
      const next = new Set(was)
      if (!next.delete(slug)) next.add(slug)
      return next
    })

  return (
    <>
      <Rise>
        <section className="mb-6">
          <div className="flex items-center gap-3">
            <BackLink to={WELCOME_PATH} label={t.ui.backToPicker} />
            <h1 className="font-serif text-[28px] leading-tight tracking-tight">
              {t.projects.title}
            </h1>
          </div>
          <p className="mt-2 max-w-2xl text-muted">
            {t.projects.intro}{' '}
            <button
              type="button"
              onClick={() => setExplaining(true)}
              className="text-accent transition-colors hover:text-clay"
            >
              {t.projects.organised}
            </button>
          </p>
          <Modal
            open={explaining}
            onClose={() => setExplaining(false)}
            title={t.projects.organised}
          >
            <ProjectsDiagram />
          </Modal>
        </section>
      </Rise>

      <Rise index={1}>
        <LookFirst home={home} />
      </Rise>

      <Rise index={2}>
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          <div role="group" aria-label={t.projects.chipsAria} className="flex flex-wrap gap-1">
            {CHIPS.filter((one) => one !== 'look' || (counts.look ?? 0) > 0).map((one) => (
              <Chip
                key={one}
                label={t.projects.chips[one]}
                count={counts[one] ?? 0}
                pressed={chip === one}
                onPress={() => setChip(one)}
              />
            ))}
          </div>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t.projects.filterPlaceholder}
            aria-label={t.projects.filterAria}
            // Shares its line with the two buttons on a phone, and keeps to the right above that.
            className="min-w-0 flex-1 basis-40 rounded-lg border border-line bg-panel px-3 py-1.5 outline-none transition-colors placeholder:text-faint focus:border-accent sm:ml-auto sm:w-56 sm:flex-none"
          />
          <PauseButton watch={watch} />
          <UpdateButton watch={watch} />
        </div>
      </Rise>

      <Rise index={3}>
        <Panel className="overflow-hidden">
          <ProjectsTable
            rows={rows}
            home={home}
            onToggle={everything ? undefined : toggle}
            rowRef={rowRef}
          />
          {rows.length === 0 && (
            <p className="px-4 py-8 text-center text-muted">
              {t.projects.nothingMatches(filter.needle ? query.trim() : null)}
            </p>
          )}
        </Panel>
      </Rise>

      {transient > 0 && (
        <Rise index={4}>
          <label className="mt-3 flex w-fit cursor-pointer items-center gap-1.5 text-muted transition-colors select-none hover:text-text">
            <input
              type="checkbox"
              checked={showTransient}
              onChange={(event) => setShowTransient(event.target.checked)}
              className="accent-accent"
            />
            {t.projects.includeTemporary(transient)}
          </label>
          {!showTransient && (
            <p className="mt-1 max-w-2xl text-muted">{t.projects.hiddenNote(transient)}</p>
          )}
        </Rise>
      )}
    </>
  )
}
