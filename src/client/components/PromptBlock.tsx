import { useRef, useState } from 'react'
import { CLAUDE_PROMPT_LIMIT } from '../../shared/routes'
import { openInClaude } from '../api'
import { useT } from '../i18n'
import { Button, CopyButton } from './ui'

/**
 * Opens the prompt in a new Claude Code session of the desktop app, in `folder`. The app asks the
 * person to confirm the folder and waits for them to send the prompt: nothing runs on its own.
 */
const OpenInClaude = ({ text, folder }: { text: string; folder: string }) => {
  const t = useT()
  const [state, setState] = useState<'idle' | 'pending' | 'done'>('idle')
  const [error, setError] = useState<string | null>(null)
  const tooLong = text.length > CLAUDE_PROMPT_LIMIT
  return (
    <span className="flex flex-col items-end gap-1" title={t.claude.hint}>
      <Button
        primary
        disabled={state === 'pending' || tooLong}
        onClick={() => {
          setState('pending')
          setError(null)
          openInClaude(text, folder).then(
            () => {
              setState('done')
              setTimeout(() => setState('idle'), 2000)
            },
            (reason: unknown) => {
              setState('idle')
              setError(reason instanceof Error ? reason.message : String(reason))
            },
          )
        }}
      >
        {state === 'done' ? `${t.claude.opened} ✓` : t.claude.open}
      </Button>
      {tooLong && <span className="text-[11px] text-faint">{t.claude.tooLong}</span>}
      {error && <span className="text-[11px] text-warn">{t.claude.failed(error)}</span>}
    </span>
  )
}

/**
 * A prompt to take away: a bar naming it with the copy button, then the text itself. One block
 * rather than a loose label, a loose button and a loose field, so the button has room of its own
 * and cannot end up sitting on the edge of the text.
 *
 * With a `folder`, the bar also offers to open the prompt straight in Claude Code there.
 *
 * The field is read-only and selects itself on focus, which is also the fallback when the
 * clipboard is refused: the text is already selected, so a keyboard copy still works.
 */
export const PromptBlock = ({
  label,
  text,
  copy,
  copied,
  rows = 14,
  folder,
}: {
  label: string
  text: string
  copy: string
  copied: string
  rows?: number
  folder?: string | null
}) => {
  const area = useRef<HTMLTextAreaElement>(null)

  return (
    <div className="overflow-hidden rounded-lg border border-line">
      <div className="flex items-start justify-between gap-3 border-b border-line bg-code-bg px-3 py-2">
        <span className="pt-1.5 text-[11px] tracking-wide text-faint uppercase">{label}</span>
        <span className="flex items-start gap-2">
          <CopyButton
            text={text}
            label={copy}
            done={copied}
            primary={!folder}
            onRefused={() => area.current?.select()}
          />
          {folder && <OpenInClaude text={text} folder={folder} />}
        </span>
      </div>
      <textarea
        ref={area}
        readOnly
        value={text}
        rows={rows}
        spellCheck={false}
        onFocus={(event) => event.currentTarget.select()}
        className="block w-full resize-y bg-panel px-3 py-2.5 font-mono text-[12px] leading-relaxed outline-none"
      />
    </div>
  )
}
