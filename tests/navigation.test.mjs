import test from 'node:test'
import assert from 'node:assert/strict'
import { getPageFromPath, getPageFromHash, PAGE_PATHS } from '../src/navigation.js'

test('each navigation route resolves to its own page', () => {
  for (const [page, path] of Object.entries(PAGE_PATHS)) {
    assert.equal(getPageFromPath(path), page)
  }
})

test('a trailing slash does not change the selected page', () => {
  assert.equal(getPageFromPath('/biblioteca/'), 'biblioteca')
})

test('unknown paths safely fall back to the home page', () => {
  assert.equal(getPageFromPath('/rota-inexistente'), 'inicio')
})

test('internal section links resolve to their independent pages', () => {
  assert.equal(getPageFromHash('#funcionalidades'), 'funcionalidades')
  assert.equal(getPageFromHash('faq'), 'faq')
  assert.equal(getPageFromHash('#inexistente'), null)
})
