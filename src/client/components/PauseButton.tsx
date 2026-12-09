import { useT } from '../i18n'
import type { Watch } from '../watch'

/**
 * Holds the page still while it is being read. Changes on disk are still counted, shown beside
 * the glyph, and taken in the moment it is resumed.
 */
export const PauseButton = ({ watch }: { watch: Watch }) => {
  const t = useT()
  return (
    <button
      type="button"
      onClick={watch.togglePause}
      aria-pressed={watch.paused}
      title={watch.paused ? t.projects.resumeHint(watch.pending) : t.projects.pauseHint}
      className={
        watch.paused
          ? 'shrink-0 rounded-lg border border-warn-line bg-warn-bg px-2.5 py-1.5 leading-5 whitespace-nowrap tabular-nums'
          : 'shrink-0 rounded-lg border border-line bg-panel px-2.5 py-1.5 leading-5 whitespace-nowrap text-muted transition-colors hover:border-line-strong'
      }
    >
      {watch.paused
        ? `▶ ${t.projects.resume}${watch.pending > 0 ? ` · ${watch.pending}` : ''}`
        : `⏸ ${t.projects.pause}`}
    </button>
  )
}
