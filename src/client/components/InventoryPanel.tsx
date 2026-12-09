import type { InventoryItem } from '../../shared/types'
import { tokens, truncate } from '../format'
import { useT } from '../i18n'
import { useInventory } from '../queries'
import { Disclosure } from './Disclosure'
import { Badge, Failed, Loading, Mono, Muted, Panel } from './ui'

const KINDS: InventoryItem['kind'][] = ['skill', 'agent', 'command', 'style', 'agent-memory']

/**
 * What a session in this directory can be offered beyond its instructions: skills, sub-agents,
 * commands and output styles, wherever they come from. Each one's description is in context from
 * the start, so the descriptions are what is weighed here; the body loads only when it is used.
 */
export const InventoryPanel = ({
  home,
  slug,
  active,
}: {
  home: string
  slug: string
  active: boolean
}) => {
  const t = useT()
  const { data, error, isPending } = useInventory(home, slug, active)
  if (isPending) return <Loading what={t.inventory.loading} />
  if (error) return <Failed error={error} />

  const total = data.items.reduce((sum, item) => sum + item.descriptionChars, 0)
  const memory = data.items.some((item) => item.kind === 'agent-memory')
  return (
    <div className="space-y-6">
      <p className="text-muted">
        {t.inventory.intro(data.items.length, tokens(Math.round(total / 4)))}{' '}
        {!memory && t.inventory.noAgentMemory}
      </p>
      {KINDS.map((kind) => {
        const items = data.items.filter((item) => item.kind === kind)
        if (items.length === 0) return null
        const chars = items.reduce((sum, item) => sum + item.descriptionChars, 0)
        return (
          <section key={kind}>
            <div className="mb-2 flex items-baseline gap-3 px-1">
              <h2 className="font-semibold">{t.inventory.kinds[kind]}</h2>
              <Muted>
                {items.length} · ≈{tokens(Math.round(chars / 4))}
              </Muted>
            </div>
            <Panel className="overflow-hidden">
              {items.map((item) => (
                <Disclosure
                  key={item.path}
                  className="border-b border-line last:border-0"
                  summary={() => (
                    <span className="flex min-w-0 items-baseline gap-2">
                      <Mono className="shrink-0">{item.name}</Mono>
                      <Badge>{item.plugin ?? t.inventory.scopes[item.scope]}</Badge>
                      <span className="min-w-0 flex-1 truncate">
                        <Muted>{item.description ? truncate(item.description, 140) : ''}</Muted>
                      </span>
                      <span className="shrink-0 tabular-nums">
                        <Muted>≈{tokens(Math.round(item.descriptionChars / 4))}</Muted>
                      </span>
                    </span>
                  )}
                >
                  {() => (
                    <div className="px-4 py-3 text-[12px]">
                      <p className="mb-2 whitespace-pre-wrap">{item.description ?? '—'}</p>
                      <Mono>
                        <Muted>{item.path}</Muted>
                      </Mono>
                    </div>
                  )}
                </Disclosure>
              ))}
            </Panel>
          </section>
        )
      })}
    </div>
  )
}
