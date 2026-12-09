import type { ApiRequests } from '../../shared/types'
import { tokens, useWhen } from '../format'
import { useT } from '../i18n'
import { Disclosure } from './Disclosure'
import { Badge, Mono, Muted, Panel } from './ui'

/**
 * What was actually sent, as Claude Code recorded it: the exact system blocks and tool list of
 * the shape the last request used, and how many shapes the session went through. The layers
 * above are reconstructed from what was injected; this is the request itself.
 */
export const ApiPanel = ({ api }: { api: ApiRequests }) => {
  const t = useT()
  const when = useWhen()
  const latest = api.latest
  const systemChars = latest?.system.reduce((sum, block) => sum + block.chars, 0) ?? 0
  const toolChars = latest?.tools.reduce((sum, tool) => sum + tool.chars, 0) ?? 0
  return (
    <section>
      <div className="mb-2 flex flex-wrap items-baseline gap-x-3 px-1">
        <h2 className="font-semibold">{t.api.title}</h2>
        <span className="min-w-0 flex-1">
          <Muted>{t.api.hint(api.requests, api.shapes.length)}</Muted>
        </span>
      </div>
      <Panel className="overflow-hidden">
        {api.last && (
          <p className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5">
            <Muted>{t.api.last}</Muted>
            {api.last.model && <Badge>{api.last.model}</Badge>}
            {api.last.effort && <Badge>{t.api.effort(api.last.effort)}</Badge>}
            {api.last.maxTokens !== null && <Badge>{t.api.maxTokens(api.last.maxTokens)}</Badge>}
            <Muted>{when(api.last.at)}</Muted>
          </p>
        )}
        {latest ? (
          <>
            {latest.system.map((block, index) => (
              <Disclosure
                key={index}
                className="border-b border-line"
                summary={() => (
                  <span className="flex min-w-0 items-baseline gap-2">
                    <Mono className="shrink-0">{t.api.block(index + 1)}</Mono>
                    <span className="min-w-0 flex-1 truncate">
                      <Muted>{block.text.slice(0, 140)}</Muted>
                    </span>
                    <span className="shrink-0 tabular-nums">
                      <Muted>≈{tokens(Math.round(block.chars / 4))}</Muted>
                    </span>
                  </span>
                )}
              >
                {() => (
                  <pre className="max-h-[32rem] overflow-auto bg-panel px-4 py-3 font-mono text-[12px] whitespace-pre-wrap">
                    {block.text}
                  </pre>
                )}
              </Disclosure>
            ))}
            <Disclosure
              className="border-b border-line last:border-0"
              summary={() => (
                <span className="flex min-w-0 items-baseline gap-2">
                  <Mono className="shrink-0">{t.api.tools(latest.tools.length)}</Mono>
                  <span className="min-w-0 flex-1" />
                  <span className="shrink-0 tabular-nums">
                    <Muted>≈{tokens(Math.round(toolChars / 4))}</Muted>
                  </span>
                </span>
              )}
            >
              {() => (
                <ul className="columns-2 gap-6 px-4 py-3 text-[12px] sm:columns-3">
                  {latest.tools.map((tool) => (
                    <li key={tool.name} className="flex justify-between gap-2">
                      <Mono className="truncate">{tool.name}</Mono>
                      <Muted>≈{tokens(Math.round(tool.chars / 4))}</Muted>
                    </li>
                  ))}
                </ul>
              )}
            </Disclosure>
            <p className="px-4 py-2 text-[12px]">
              <Muted>
                {t.api.total(
                  tokens(Math.round(systemChars / 4)),
                  tokens(Math.round(toolChars / 4)),
                )}
              </Muted>
            </p>
          </>
        ) : (
          <p className="px-4 py-3">
            <Muted>{t.api.noShape}</Muted>
          </p>
        )}
      </Panel>
    </section>
  )
}
