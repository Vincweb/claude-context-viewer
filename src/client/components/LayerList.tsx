import { useState } from 'react'
import type { Layer, LayerBlock } from '../../shared/types'
import { weighed } from '../format'
import { GROUPS } from '../groups'
import { useT } from '../i18n'
import { groupBlocks, searchLayers, type Found } from '../window'
import { Disclosure } from './Disclosure'
import { Badge, Mono, Muted, Panel, Rise } from './ui'

const Text = ({ text }: { text: string }) => (
  <pre className="max-h-[32rem] overflow-auto bg-panel px-4 py-3 font-mono text-[12px] whitespace-pre-wrap">
    {text}
  </pre>
)

const BlockRow = ({ block }: { block: LayerBlock }) => (
  <Disclosure
    className="border-b border-line last:border-0"
    summary={() => (
      <span className="flex min-w-0 items-baseline gap-3">
        <span className="min-w-0 flex-1 truncate">
          <Mono>{block.title}</Mono>
        </span>
        <span className="shrink-0 tabular-nums">
          <Muted>{weighed(block.chars)}</Muted>
        </span>
      </span>
    )}
  >
    {() => <Text text={block.text} />}
  </Disclosure>
)

/**
 * A layer's blocks. Where they come in groups — the tools of an MCP server — each group is one
 * row with its weight, since "which connector costs what" is the question fifty tools hide.
 */
const Blocks = ({ blocks }: { blocks: LayerBlock[] }) => {
  const t = useT()
  if (!blocks.some((block) => block.group))
    return (
      <>
        {blocks.map((block, index) => (
          <BlockRow key={index} block={block} />
        ))}
      </>
    )
  return (
    <>
      {groupBlocks(blocks).map((group) => (
        <Disclosure
          key={group.name}
          className="border-b border-line last:border-0"
          summary={() => (
            <span className="flex min-w-0 items-baseline gap-3">
              <span className="min-w-0 flex-1 truncate font-medium">{group.name || '—'}</span>
              <Muted>{t.session.blocksIn(group.blocks.length)}</Muted>
              <span className="w-16 shrink-0 text-right tabular-nums">{weighed(group.chars)}</span>
            </span>
          )}
        >
          {() => (
            <div className="pl-5">
              {group.blocks.map((block, index) => (
                <BlockRow key={index} block={block} />
              ))}
            </div>
          )}
        </Disclosure>
      ))}
    </>
  )
}

const LayerRow = ({
  layer,
  widest,
  color,
  index,
}: {
  layer: Layer
  widest: number
  color: string
  index: number
}) => {
  const t = useT()
  return (
    <Disclosure
      className="border-b border-line last:border-0"
      summary={() => (
        <span className="flex min-w-0 items-center gap-3">
          <span className="min-w-0 flex-1">
            <span className="font-medium">{t.session.layers[layer.type] ?? layer.label}</span>{' '}
            <Mono>
              <Muted>{layer.type}</Muted>
            </Mono>
            {layer.occurrences > 1 && (
              <>
                {' '}
                <Badge>×{layer.occurrences}</Badge>
              </>
            )}
          </span>
          <span className="hidden h-2 w-40 shrink-0 overflow-hidden rounded-full bg-code-bg sm:block">
            <span
              className="animate-grow-x origin-left block h-full rounded-full"
              style={{
                width: `${Math.max(2, (layer.chars / widest) * 100)}%`,
                background: color,
                animationDelay: `${200 + Math.min(index, 10) * 40}ms`,
              }}
            />
          </span>
          <span className="w-16 shrink-0 text-right tabular-nums">{weighed(layer.chars)}</span>
        </span>
      )}
    >
      {() => (
        <div className="bg-code-bg">
          <Blocks blocks={layer.blocks} />
        </div>
      )}
    </Disclosure>
  )
}

/** One block a search found: where it is, how often, and the words around the first match. */
const FoundRow = ({ found }: { found: Found }) => {
  const t = useT()
  const { layer, block, hits, excerpt } = found
  return (
    <Disclosure
      className="border-b border-line last:border-0"
      summary={() => (
        <span className="block min-w-0">
          <span className="flex min-w-0 items-baseline gap-3">
            <span className="min-w-0 flex-1 truncate">
              <span className="font-medium">{t.session.layers[layer.type] ?? layer.label}</span>{' '}
              <Mono>
                <Muted>{block.title}</Muted>
              </Mono>
            </span>
            {hits > 1 && <Muted>{t.session.search.hits(hits)}</Muted>}
            <span className="w-16 shrink-0 text-right tabular-nums">
              <Muted>{weighed(block.chars)}</Muted>
            </span>
          </span>
          <span className="mt-0.5 block truncate font-mono text-[12px] text-muted">
            {excerpt.before}
            {excerpt.match && (
              <mark className="rounded-[3px] bg-accent-soft px-0.5 text-accent">
                {excerpt.match}
              </mark>
            )}
            {excerpt.after}
          </span>
        </span>
      )}
    >
      {() => <Text text={block.text} />}
    </Disclosure>
  )
}

/**
 * Every layer of the stack, group by group, each one opening onto the exact text it loaded. The
 * search runs over that text: "where does this rule come from" is asked of the whole stack, not of
 * one layer at a time.
 */
export const LayerList = ({ layers }: { layers: Layer[] }) => {
  const t = useT()
  const [query, setQuery] = useState('')
  const widest = Math.max(...layers.map((layer) => layer.chars), 1)
  const found = searchLayers(layers, query)
  const searching = query.trim().length >= 2

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t.session.search.placeholder}
          aria-label={t.session.search.label}
          className="w-full max-w-md rounded-lg border border-line bg-panel px-3 py-1.5 outline-none transition-colors placeholder:text-faint focus:border-clay"
        />
        {searching && (
          <Muted>
            {found.length === 0
              ? t.session.search.none
              : t.session.search.found(
                  found.length,
                  new Set(found.map((one) => one.layer.type)).size,
                )}
          </Muted>
        )}
      </div>

      {searching && found.length > 0 && (
        <Panel className="overflow-hidden">
          {found.map((one) => (
            <FoundRow key={`${one.layer.type}:${one.block.key}`} found={one} />
          ))}
        </Panel>
      )}

      {!searching &&
        GROUPS.map((group, groupIndex) => {
          const inGroup = layers.filter((layer) => layer.group === group.key)
          if (inGroup.length === 0) return null
          const chars = inGroup.reduce((sum, layer) => sum + layer.chars, 0)
          return (
            <Rise key={group.key} index={groupIndex}>
              <section>
                <div className="mb-2 flex flex-wrap items-baseline gap-x-3 px-1">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: group.color }}
                    aria-hidden
                  />
                  <h3 className="font-semibold">{t.groups[group.key].title}</h3>
                  <span className="tabular-nums">
                    <Muted>{weighed(chars)}</Muted>
                  </span>
                  <span className="min-w-0 flex-1">
                    <Muted>{t.groups[group.key].hint}</Muted>
                  </span>
                </div>
                <Panel className="overflow-hidden">
                  {inGroup.map((layer, index) => (
                    <LayerRow
                      key={layer.type}
                      layer={layer}
                      widest={widest}
                      color={group.color}
                      index={index}
                    />
                  ))}
                </Panel>
              </section>
            </Rise>
          )
        })}
    </div>
  )
}
