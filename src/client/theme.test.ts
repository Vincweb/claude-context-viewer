import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { THEME_KEY, themeOf } from './theme'

test('a stored theme is one of the two forced ones, anything else follows the system', () => {
  assert.equal(themeOf('light'), 'light')
  assert.equal(themeOf('dark'), 'dark')
  for (const other of [null, '', 'system', 'Dark', 'sepia']) assert.equal(themeOf(other), 'system')
})

test('the page sets a forced theme before its first paint, from the same key', () => {
  const page = fs.readFileSync(path.join(import.meta.dirname, 'index.html'), 'utf8')
  const head = page.slice(0, page.indexOf('</head>'))
  const script = /<script>([^<]*)<\/script>/.exec(head)?.[1] ?? ''
  assert.ok(script.includes(`localStorage.getItem('${THEME_KEY}')`), `it reads ${THEME_KEY}`)
  assert.ok(script.includes('dataset.theme'), 'it sets data-theme')
})
