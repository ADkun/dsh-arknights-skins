import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { HASHED, classesIn } from './semantic.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const resolveCode = readFileSync(new URL('../core/resolve.js', import.meta.url), 'utf8')
globalThis.CSS ??= { escape: (s) => s.replace(/[^a-zA-Z0-9_-]/g, (ch) => '\\' + ch), supports: () => true }

const sheet = (plugin, path, selectors) => ({
  ownerNode: { dataset: { plugin, path } },
  cssRules: selectors.map((selectorText) => ({ selectorText })),
})
const modal = (hash) => sheet('@deepseek-ai/dsh-client-ui-primitives', 'src/client/Modal.module.css', [
  '.' + hash + '_root .' + hash + '_dialog',
])
const button = (hash) => sheet('@deepseek-ai/dsh-client-ui-primitives', 'src/client/Button.module.css', [
  '.' + hash + '_button, .' + hash + '_primary',
])

function mount(sheets) {
  const SELECTORS = {
    'modal.root': { s: '[class~="rl:ui-primitives/Modal.root"]' },
    'modal.dialog': { s: '[class~="rl:ui-primitives/Modal.dialog"] [class~="rl:ui-primitives/Button.button"]' },
  }
  const SKIN_CSS = '[class~="rl:ui-primitives/Modal.root"] [class~="rl:ui-primitives/Modal.dialog"] [class~="rl:ui-primitives/Button.button"] { color: red }'
  const document = { styleSheets: sheets }
  const window = {}
  const resolver = new Function('document', 'window', 'SELECTORS', 'SKIN_CSS', 'PKG', resolveCode + '\nreturn resolver')(document, window, SELECTORS, SKIN_CSS, 'dsh-arknights-skins')
  return { SELECTORS, document, window, resolver }
}

test('one skin build resolves the same semantic targets for different DSH builds', () => {
  for (const [modalHash, buttonHash] of [['YND1Ca', 'D8qCfW'], ['_7dXmda', 'D8qCfW'], ['newA11', '-newB2']]) {
    const { SELECTORS, resolver } = mount([modal(modalHash), button(buttonHash)])
    assert.equal(resolver.run(), true)
    assert.equal(SELECTORS['modal.root'].s, '[class~="' + modalHash + '_root"]')
    assert.equal(SELECTORS['modal.dialog'].s, '[class~="' + modalHash + '_dialog"] [class~="' + buttonHash + '_button"]')
    assert.match(resolver.css(), new RegExp('\\.' + modalHash.replace(/[-]/g, '\\-') + '_root'))
    assert.doesNotMatch(resolver.css(), /rl:/)
    assert.deepEqual(resolver.state().pending, [])
    assert.deepEqual(resolver.state().stale, [])
  }
})

test('late stylesheets resolve on the next pass and recompile CSS', () => {
  const { SELECTORS, document, resolver } = mount([modal('YND1Ca')])
  assert.equal(resolver.run(), true)
  assert.equal(SELECTORS['modal.dialog'].s, '[class~="YND1Ca_dialog"] [class~="rl:ui-primitives/Button.button"]')
  assert.deepEqual(resolver.state().pending, ['ui-primitives/Button.button'])
  const first = resolver.css()
  document.styleSheets.push(button('D8qCfW'))
  assert.equal(resolver.run(), true)
  assert.equal(SELECTORS['modal.dialog'].s, '[class~="YND1Ca_dialog"] [class~="D8qCfW_button"]')
  assert.notEqual(resolver.css(), first)
  assert.deepEqual(resolver.state().pending, [])
})

test('loaded modules with a removed part are stale; duplicate owners are ambiguous', () => {
  const { resolver, document } = mount([modal('YND1Ca'), button('D8qCfW')])
  resolver.run()
  const missingPart = mount([sheet('@deepseek-ai/dsh-client-ui-primitives', 'src/client/Modal.module.css', ['.YND1Ca_root'])])
  missingPart.resolver.run()
  assert.deepEqual(missingPart.resolver.state().stale, ['ui-primitives/Modal.dialog'])
  const ambiguous = mount([
    modal('YND1Ca'), button('D8qCfW'),
    sheet('@deepseek-ai/dsh-client-ui-primitives', 'src/other/Modal.module.css', ['.abc123_root']),
  ])
  ambiguous.resolver.run()
  assert.deepEqual(ambiguous.resolver.state().ambiguous, ['ui-primitives/Modal.root'])
  assert.match(ambiguous.SELECTORS['modal.root'].s, /^\[class~="rl:ui-primitives\/Modal.root"\]$/)
})

test('the skin ignores its own stylesheets', () => {
  const { resolver } = mount([sheet('dsh-arknights-skins', 'skin.css', ['.own123_root'])])
  resolver.run()
  assert.deepEqual(resolver.state().pending, ['ui-primitives/Modal.root', 'ui-primitives/Modal.dialog', 'ui-primitives/Button.button'])
})

test('skin sources contain no DSH build hashes', () => {
  const sources = [
    ['core/selectors.mjs', readFileSync(new URL('../core/selectors.mjs', import.meta.url), 'utf8')],
    ...readdirSync(new URL('../skins/rhine-lab/css/', import.meta.url)).filter((f) => f.endsWith('.css')).map((f) => [
      'skins/rhine-lab/css/' + f,
      readFileSync(new URL('../skins/rhine-lab/css/' + f, import.meta.url), 'utf8'),
    ]),
  ]
  for (const [name, text] of sources) {
    for (const { value, ref } of classesIn(text)) {
      assert.equal(HASHED.test(value), false, name + ': hard-coded ' + value)
      assert.ok(ref, name + ': ' + value)
    }
  }
})
