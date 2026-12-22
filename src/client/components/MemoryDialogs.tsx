import type { MemoryReport } from '../../shared/types'
import { buildFixPrompt } from '../fixPrompt'
import { useT } from '../i18n'
import { Modal } from './Modal'
import { PromptBlock } from './PromptBlock'
import { Eyebrow } from './ui'

/**
 * The repair, as a prompt. The page never writes, so the fix is handed to the tool that does:
 * what each problem means, then the exact text to paste into Claude Code, with every file and link
 * named so nothing has to be guessed at.
 */
export const FixDialog = ({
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

/**
 * A question only Claude can answer, as a prompt: whether two memories contradict each other,
 * which of them belong in the repository. Opened from a button, so the list of memories is what
 * the tab shows first, not two long prompts.
 */
export const PromptDialog = ({
  title,
  text,
  label,
  prompt,
  folder,
  open,
  onClose,
}: {
  title: string
  text: string
  label: string
  prompt: string
  folder: string
  open: boolean
  onClose: () => void
}) => {
  const t = useT()
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="mb-4 text-muted">{text}</p>
      <PromptBlock
        label={label}
        text={prompt}
        copy={t.fix.copy}
        copied={t.fix.copied}
        rows={12}
        folder={folder}
      />
    </Modal>
  )
}
