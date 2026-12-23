/**
 * What the commands print with: lines, columns, and a little colour and drawing where a terminal
 * will show it. No dependency: a handful of escape codes, left out when the output is a pipe or a
 * file, when `NO_COLOR` is set, and never part of `--json`.
 */

export const out = (line = '') => process.stdout.write(`${line}\n`)

export const fail = (message: string) => {
  process.stderr.write(`✗ ${message}\n`)
  return 2
}

export const printJson = (value: unknown) => out(JSON.stringify(value, null, 2))

/** A token count the way the page writes it: 1.2k from a thousand up. */
export const compact = (tokens: number) =>
  tokens >= 1000 ? `${(tokens / 1000).toFixed(1)}k` : String(tokens)

/** A weighed size: characters over four. */
export const kTokens = (chars: number) => compact(Math.round(chars / 4))

const ESC = String.fromCharCode(27)
const STYLES = {
  bold: ['1', '22'],
  dim: ['2', '22'],
  green: ['32', '39'],
  yellow: ['33', '39'],
  red: ['31', '39'],
  // The page's clay, from the 256-colour cube every current terminal carries.
  clay: ['38;5;173', '39'],
} as const

export type Style = keyof typeof STYLES

/** https://no-color.org and https://force-color.org: the two switches a person may have set. */
const colourful = () => {
  const forced = process.env.FORCE_COLOR
  if (forced !== undefined && forced !== '') return forced !== '0'
  return process.stdout.isTTY === true && !process.env.NO_COLOR
}

export const paint = (style: Style, text: string) => {
  if (!colourful() || text === '') return text
  const [on, off] = STYLES[style]
  return `${ESC}[${on}m${text}${ESC}[${off}m`
}

const CODES = new RegExp(`${ESC}\\[[\\d;]*m`, 'g')

/** How many columns a string takes once its colour codes are set aside. */
export const width = (text: string) => text.replace(CODES, '').length

export const pad = (value: string, columns: number) =>
  width(value) >= columns ? value : value + ' '.repeat(columns - width(value))

/** A string cut to fit, with an ellipsis where it was cut. For plain text only. */
export const fit = (value: string, columns: number) =>
  value.length <= columns ? value : `${value.slice(0, Math.max(0, columns - 1))}…`

/** A share of something as a bar of `columns` cells: the part that is, then the part that is not. */
export const bar = (share: number, columns = 10) => {
  const safe = Number.isFinite(share) ? Math.min(1, Math.max(0, share)) : 0
  // Anything that is there at all gets a cell: a sliver is not nothing.
  const filled = safe === 0 ? 0 : Math.max(1, Math.round(safe * columns))
  return paint('clay', '█'.repeat(filled)) + paint('dim', '░'.repeat(columns - filled))
}

const STEPS = '▁▂▃▄▅▆▇█'

/**
 * A run of values as one line of blocks, `columns` wide at most: each cell is the highest value of
 * its stretch, so a peak between two cells is never smoothed away.
 */
export const spark = (values: number[], columns = 60) => {
  if (values.length === 0) return ''
  const cells = Math.min(columns, values.length)
  const top = Math.max(...values, 1)
  let line = ''
  for (let cell = 0; cell < cells; cell++) {
    const from = Math.floor((cell * values.length) / cells)
    const to = Math.max(from + 1, Math.floor(((cell + 1) * values.length) / cells))
    const highest = Math.max(...values.slice(from, to))
    line += STEPS[Math.max(0, Math.ceil((highest / top) * STEPS.length) - 1)] ?? ''
  }
  return line
}

/** Rows as aligned columns, two spaces apart; the last column is left as long as it is. */
export const table = (rows: string[][]) => {
  const widths: number[] = []
  for (const row of rows)
    row.forEach((cell, index) => {
      widths[index] = Math.max(widths[index] ?? 0, width(cell))
    })
  return rows.map((row) =>
    row
      .map((cell, index) => (index === row.length - 1 ? cell : pad(cell, widths[index] ?? 0)))
      .join('  ')
      .trimEnd(),
  )
}

/**
 * One line of the check-up: what was looked at, what was found, and — when it needs a look — the
 * command that shows it, on a line of its own so it can be copied.
 */
export const finding = (what: string, found: string, next: string | null) => {
  out(`${next ? paint('yellow', '!') : paint('green', '✓')} ${what}: ${found}`)
  if (next) out(`    ${paint('dim', '→')} ${next}`)
}
