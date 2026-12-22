import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { bar, compact, fit, kTokens, pad, paint, spark, table, width } from './term'

const forced = process.env.FORCE_COLOR
const none = process.env.NO_COLOR

const colour = (on: boolean) => {
  process.env.FORCE_COLOR = on ? '1' : '0'
}

afterEach(() => {
  if (forced === undefined) delete process.env.FORCE_COLOR
  else process.env.FORCE_COLOR = forced
  if (none === undefined) delete process.env.NO_COLOR
  else process.env.NO_COLOR = none
})

test('colour is left out of a pipe, and of a terminal that asked for none', () => {
  delete process.env.FORCE_COLOR
  // Under the test runner stdout is a pipe: nothing is painted.
  assert.equal(paint('bold', 'title'), 'title')
  colour(true)
  assert.notEqual(paint('bold', 'title'), 'title')
  assert.equal(width(paint('bold', 'title')), 5)
  colour(false)
  assert.equal(paint('bold', 'title'), 'title')
})

test('padding counts the columns a painted string takes, not its codes', () => {
  colour(true)
  assert.equal(width(pad(paint('green', 'ok'), 6)), 6)
  assert.equal(pad('long enough', 4), 'long enough')
})

test('a bar gives a sliver one cell and nothing none', () => {
  colour(false)
  assert.equal(bar(0, 10), '░░░░░░░░░░')
  assert.equal(bar(0.001, 10), '█░░░░░░░░░')
  assert.equal(bar(0.5, 10), '█████░░░░░')
  assert.equal(bar(3, 10), '██████████')
  assert.equal(bar(Number.NaN, 4), '░░░░')
})

test('a sparkline keeps the peak of each stretch', () => {
  assert.equal(spark([]), '')
  assert.equal(spark([1, 8]), '▁█')
  // Six values in three cells: the 8 hidden in the middle stretch still shows as the highest.
  assert.equal(spark([1, 1, 2, 8, 1, 1], 3), '▁█▁')
  assert.equal(spark(new Array<number>(200).fill(5), 60).length, 60)
})

test('token figures are written as the page writes them', () => {
  assert.equal(compact(999), '999')
  assert.equal(compact(1234), '1.2k')
  assert.equal(kTokens(4000), '1.0k')
  assert.equal(fit('a long title', 6), 'a lon…')
  assert.equal(fit('short', 6), 'short')
})

test('a table aligns every column but the last', () => {
  assert.deepEqual(
    table([
      ['ID', 'WINDOW', 'TITLE'],
      ['abcdef', '1.2k', 'a title that runs on'],
    ]),
    ['ID      WINDOW  TITLE', 'abcdef  1.2k    a title that runs on'],
  )
})
