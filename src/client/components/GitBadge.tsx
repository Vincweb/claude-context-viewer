import type { WorktreeGit } from '../../shared/types'
import { useT } from '../i18n'
import { Badge } from './ui'

/**
 * What removing a worktree would lose, in one badge: nothing (safe), or the first thing that
 * would go. The full count sits in the tooltip.
 */
export const GitBadge = ({ state }: { state: WorktreeGit | undefined }) => {
  const t = useT()
  if (!state) return null
  const detail = t.git.detail(state)
  if (state.safe)
    return (
      <span title={detail}>
        <Badge tone="accent">{t.git.safe}</Badge>
      </span>
    )
  const first =
    state.changed === null || state.untracked === null || state.unpushed === null
      ? t.git.unknown
      : state.changed + state.untracked > 0
        ? t.git.changes(state.changed + state.untracked)
        : t.git.unpushed(state.unpushed)
  return (
    <span title={detail}>
      <Badge tone="warn">{first}</Badge>
    </span>
  )
}
