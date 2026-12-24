import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { collectModules, sourceTexts, readFingerprints } from './modules.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const { planRehash, indexClasses, applyRenames, classesInSelector } = new Function(
  'SELECTORS', 'window', readFileSync(new URL('../core/resolve.js', import.meta.url), 'utf8')
    + '\nreturn {planRehash,indexClasses,applyRenames,classesInSelector}',
)({}, {})
const ref = { oldABC: { source: 'ui/Checkbox.module.css', used: ['checkbox'], parts: ['checkbox'] } }

test('the current fingerprint inventory covers all selectors and direct CSS tokens', async () => {
  const fp = readFingerprints(root)
  const mods = collectModules(await sourceTexts(root))
  assert.deepEqual(Object.keys(fp).sort(), Object.keys(mods).sort())
  for (const [hash, mod] of Object.entries(mods)) {
    assert.ok(fp[hash].source)
    for (const part of mod.used) assert.ok(fp[hash].parts.includes(part), hash + '_' + part)
  }
})
test('single-part fingerprint ties are rejected without ownership metadata', () => {
  const plan = planRehash(ref, indexClasses(['_R3yva_checkbox', 'xfoxfW_checkbox']))
  assert.deepEqual(plan.ambiguous, ['oldABC'])
  assert.deepEqual(plan.renames, {})
})
test('distinguish identical names by owner and path, and wait for lazy modules', () => {
  const data = { _R3yva_checkbox: ['ui/Questions.module.css'], xfoxfW_checkbox: ['ui/Checkbox.module.css'] }
  assert.equal(planRehash(ref, indexClasses(Object.keys(data), data)).renames.oldABC, 'xfoxfW')
  assert.deepEqual(planRehash(ref, indexClasses(['_R3yva_checkbox'], data)).pending, ['oldABC'])
})
test('detect missing used parts even with an unchanged module hash', () => {
  const mods = collectModules(['[class~="wtg9ga_panelRow"] [class~="wtg9ga_panelActive"]'])
  const plan = planRehash(mods, indexClasses(['wtg9ga_panelRow']))
  assert.deepEqual(plan.missing, ['wtg9ga_panelActive'])
  assert.equal(plan.ok.length, 0)
})
test('do not collapse two modules into a single destination', () => {
  const mods = collectModules(['[class~="oldABC_checkbox"] [class~="xfoxfW_checkbox"]'])
  assert.deepEqual(planRehash(mods, indexClasses(['xfoxfW_checkbox'])).ambiguous, ['oldABC'])
})
test('rename whole tokens once even when two prefixes swap', () => {
  const s = '[class~="oldABC_x"] [class~="_0b_jRq_y"] [aria-label="oldABC_x"]'
  assert.equal(applyRenames(s, { oldABC: '_0b_jRq', _0b_jRq: 'oldABC' }),
    '[class~="_0b_jRq_x"] [class~="oldABC_y"] [aria-label="oldABC_x"]')
})
test('CSS escape decoding and underscored prefixes work in both scans', () => {
  const classes = new Set()
  classesInSelector('.-\\34 GESq_icon ._R3yva_root ._0b_jRq_bubble', classes)
  const keys = [...indexClasses(classes).keys()]
  assert.deepEqual(keys, ['-4GESq', '_R3yva', '_0b_jRq'])
  assert.deepEqual(Object.keys(collectModules([...classes].map(c => '[class~="' + c + '"]'))), keys.sort())
})
test('build rejects unconverted old references', () => {
  assert.throws(() => collectModules(['[class*="_button_1ulci"]']), /Legacy/)
})

test('offline writes reject partial exports and are idempotent for a verified rename', async t => {
  const fs = await import('node:fs')
  const { join } = await import('node:path')
  const { tmpdir } = await import('node:os')
  const { spawnSync } = await import('node:child_process')
  const dir = fs.mkdtempSync(join(tmpdir(), 'rhine-test-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  for (const path of ['scripts', 'core', 'skins/demo/css']) fs.mkdirSync(join(dir, path), { recursive: true })
  for (const path of ['core/resolve.js', 'scripts/rehash.mjs', 'scripts/modules.mjs']) fs.copyFileSync(join(root, path), join(dir, path))
  const put = (name, data) => fs.writeFileSync(join(dir, name), data)
  put('skins/demo/skin.json', '{}')
  put('skins/demo/css/test.css', '[class~="oldABC_mark"] { color: red; }')
  put('core/selectors.mjs', 'export const SELECTORS = { box: { s: \'[class~="oldABC_checkbox"]\' } }')
  const source = 'ui/Checkbox.module.css'
  put('core/fingerprints.json', JSON.stringify({ oldABC: { source, parts: ['checkbox', 'mark', 'dash'] } }))
  const snapshot = () => ['core/selectors.mjs', 'skins/demo/css/test.css', 'core/fingerprints.json']
    .map(name => fs.readFileSync(join(dir, name), 'utf8'))
  function run(input, expected) {
    put('capture.json', JSON.stringify(input))
    const result = spawnSync(process.execPath, ['scripts/rehash.mjs', 'capture.json', '--write'], { cwd: dir, encoding: 'utf8' })
    assert.equal(result.status, expected, result.stderr)
  }
  const original = snapshot()
  const full = { xfoxfW_checkbox: [source], xfoxfW_mark: [source], xfoxfW_dash: [source] }
  run({}, 1)
  run({ ...full, xfoxfW_mark: undefined }, 1)
  run({ ...full, xfoxfW_dash: undefined }, 1)
  assert.deepEqual(snapshot(), original)
  run(full, 0)
  const renamed = snapshot()
  assert.ok(renamed.every(text => text.includes('xfoxfW') && !text.includes('oldABC')))
  run(full, 0)
  assert.deepEqual(snapshot(), renamed)
})

test('0.4 removes legacy intro and discovery controls without disabling genuine missing-part checks', async () => {
  const fp = readFingerprints(root)
  const inventory = collectModules(await sourceTexts(root), fp)
  const plugins = Object.entries(inventory).filter(([, m]) =>
    /\/(PluginManagerPage|DiscoverSection)\.module\.css$/.test(m.source))
  assert.equal(plugins.length, 2)
  for (const [ref, mod] of plugins) {
    const legacy = Object.fromEntries(mod.parts.map(p => [ref + '_' + p, [mod.source]]))
    const current = Object.fromEntries(mod.parts
      .filter(p => !['pageIntro', 'infoButton'].includes(p) && !(p === 'failure' && mod.source.endsWith('/DiscoverSection.module.css')))
      .map(p => ['freshX_' + p, [mod.source]]))
    const plan = source => planRehash({ [ref]: mod }, indexClasses(Object.keys(source), source))
    assert.deepEqual(plan(legacy).ok, [ref])
    assert.deepEqual(plan(current).missing, [])
    assert.equal(plan(current).renames[ref], 'freshX')
    const required = mod.used[0]
    delete current['freshX_' + required]
    assert.deepEqual(plan(current).missing, ['freshX_' + required])
  }
})
