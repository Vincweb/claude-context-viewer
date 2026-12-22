import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { MeasuredWindow } from '../../shared/types'
import { exact, moment, tokens } from '../format'
import { useT } from '../i18n'
import { nearest, plot } from '../window'

const HEIGHT = 210
const FRAME = { left: 46, right: 18, top: 22 }
/** Room under the baseline for the first and last request numbers. */
const FOOT = 22

/** An axis label: 100k rather than 100.0k, since a gridline sits on a round number. */
const tick = (value: number) => (value >= 1000 ? `${value / 1000}k` : String(value))

/**
 * The window request after request: one line, a wash beneath it, and a mark above every
 * compaction. One series, so no legend for it; the crosshair snaps to the nearest request and
 * reads it out, with the keyboard as with the pointer.
 */
export const WindowChart = ({ window }: { window: MeasuredWindow }) => {
  const t = useT()
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(720)
  const [active, setActive] = useState<number | null>(null)

  useEffect(() => {
    const element = box.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.max(320, Math.round(entry.contentRect.width)))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const { points } = window
  const { x, y, line, area, ticks } = plot(points, { width, height: HEIGHT, ...FRAME })
  const after = new Set(window.drops.map((drop) => drop.n))
  const last = points.at(-1)
  const shown = active === null ? null : (points[active] ?? null)

  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const left = event.currentTarget.getBoundingClientRect().left
    setActive(nearest(points, event.clientX - left, x))
  }
  const step = (event: KeyboardEvent<HTMLDivElement>) => {
    const by = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (by === 0) return
    event.preventDefault()
    setActive((now) => Math.min(points.length - 1, Math.max(0, (now ?? points.length - 1) + by)))
  }

  return (
    <div
      ref={box}
      role="group"
      tabIndex={0}
      aria-label={`${t.session.window.chart(window.requests, tokens(window.now), tokens(window.peak))} ${t.session.window.chartHelp}`}
      className="relative rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-clay/50"
      onPointerMove={follow}
      onPointerLeave={() => setActive(null)}
      onKeyDown={step}
      onFocus={() => setActive((now) => now ?? points.length - 1)}
      onBlur={() => setActive(null)}
    >
      <svg width={width} height={HEIGHT + FOOT} className="block" aria-hidden>
        {ticks.map((value) => (
          <g key={value}>
            <line
              x1={FRAME.left}
              x2={width - FRAME.right}
              y1={y(value)}
              y2={y(value)}
              stroke={value === 0 ? 'var(--color-line-strong)' : 'var(--color-line-soft)'}
            />
            <text
              x={FRAME.left - 8}
              y={y(value) + 4}
              textAnchor="end"
              className="fill-faint text-[11px] tabular-nums"
            >
              {tick(value)}
            </text>
          </g>
        ))}

        <path d={area} fill="var(--color-clay)" opacity={0.1} />
        <path
          d={line}
          fill="none"
          stroke="var(--color-clay)"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {window.drops.map((drop, index) => {
          // A session that stopped on a compaction has no request after it: marked at the end.
          const at = x(drop.n ?? last?.n ?? 1)
          return (
            <path
              key={index}
              d={`M${at - 4},${FRAME.top - 14}h8l-4,7z`}
              fill="var(--color-muted)"
            />
          )
        })}

        {last && (
          <>
            <circle
              cx={x(last.n)}
              cy={y(last.tokens)}
              r={5}
              fill="var(--color-clay)"
              stroke="var(--color-panel)"
              strokeWidth={2}
            />
            <text x={FRAME.left} y={HEIGHT + 16} className="fill-faint text-[11px] tabular-nums">
              1
            </text>
            {last.n > 1 && (
              <text
                x={width - FRAME.right}
                y={HEIGHT + 16}
                textAnchor="end"
                className="fill-faint text-[11px] tabular-nums"
              >
                {exact(last.n, t.locale)}
              </text>
            )}
          </>
        )}
        <text
          x={(FRAME.left + width - FRAME.right) / 2}
          y={HEIGHT + 16}
          textAnchor="middle"
          className="fill-faint text-[11px]"
        >
          {t.session.window.axis(window.requests)}
        </text>

        {shown && (
          <>
            <line
              x1={x(shown.n)}
              x2={x(shown.n)}
              y1={FRAME.top}
              y2={y(0)}
              stroke="var(--color-muted)"
            />
            <circle
              cx={x(shown.n)}
              cy={y(shown.tokens)}
              r={5}
              fill="var(--color-accent)"
              stroke="var(--color-panel)"
              strokeWidth={2}
            />
          </>
        )}
      </svg>

      <div aria-live="polite">
        {shown && (
          <div
            className="pointer-events-none absolute top-0 z-10 w-max max-w-64 -translate-x-1/2 rounded-lg border border-line bg-panel px-3 py-2 shadow-lift"
            style={{ left: Math.min(width - 110, Math.max(110, x(shown.n))) }}
          >
            <p className="font-semibold tabular-nums">
              {exact(shown.tokens, t.locale)}{' '}
              <span className="font-normal">{t.session.window.tokens}</span>
            </p>
            <p className="text-muted">
              {t.session.window.request(shown.n)} · {moment(shown.at, t.locale)}
            </p>
            {after.has(shown.n) && <p className="text-muted">{t.session.window.afterCompaction}</p>}
          </div>
        )}
      </div>

      {window.drops.length > 0 && (
        <p className="mt-1 flex items-center gap-2 text-muted">
          <svg width={10} height={8} aria-hidden>
            <path d="M1,0h8l-4,7z" fill="var(--color-muted)" />
          </svg>
          {window.drops.length} {t.session.window.compactions(window.drops.length)}
        </p>
      )}
    </div>
  )
}
