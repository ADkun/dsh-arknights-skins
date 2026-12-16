import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { Script } from 'node:vm'
import { apply } from '../index.js'

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8')
const manifest = JSON.parse(read('package.json'))
test('the injected document uses a fixed operator and a valid boot script', () => {
  const entries = []
  apply({ on(event, cb) { assert.equal(event, 'webserver/index-inject'); cb(entries) } })
  assert.deepEqual(entries.map(x => x.kind), ['style', 'script'])
  assert.equal(entries[1].placement, 'body')
  assert.match(entries[1].text, /var operator = 'OPERATOR'/)
  assert.doesNotMatch(read('index.js'), /node:os|userInfo|process\.env/)
  new Script(entries[1].text)
})
test('the packaged client matches the version and preserves native theme and navigation', () => {
  const client = read('client.js')
  new Script(client)
  assert.ok(client.includes('const VERSION = ' + JSON.stringify(manifest.version)))
  assert.doesNotMatch(client, /theme\.setTheme\s*\(/)
  assert.doesNotMatch(read('skins/rhine-lab/features/motion.js'), /stopImmediatePropagation|\.click\(\)/)
})
test('both READMEs refer to an installable version and checked-in assets', () => {
  for (const file of ['README.md', 'README.en.md']) {
    const doc = read(file)
    assert.ok(doc.includes(manifest.name + '-' + manifest.version + '.tgz'))
    for (const [, name] of doc.matchAll(/(?:src|srcset)="([^"]+)"/g)) {
      assert.ok(existsSync(new URL('../' + name, import.meta.url)), name)
    }
  }
  assert.ok(read(manifest.dsh.bundle.patch).includes(manifest.name))
})

test('storefront screenshots, icon and demo are present in the source tree', () => {
  const shots = JSON.parse(read('screenshots.json'))
  assert.ok(Array.isArray(shots) && shots.length >= 1 && shots.length <= 8)
  assert.equal(new Set(shots).size, shots.length)
  for (const shot of shots) {
    assert.match(shot, /^docs\/screenshots\/[a-z0-9-]+\.jpg$/)
    assert.ok(existsSync(new URL('../' + shot, import.meta.url)), shot)
  }
  assert.ok(existsSync(new URL('../docs/media/icon.png', import.meta.url)))
  const demo = 'docs/media/rhine-os-720p60.mp4'
  assert.ok(existsSync(new URL('../' + demo, import.meta.url)))
  for (const doc of ['README.md', 'README.en.md']) {
    assert.ok(read(doc).includes('](' + demo + '?raw=1)'))
  }
})
