// node scripts/rehash.mjs styles.json [--write]
// Export via copy(__rhineStyles()). Plain __rhineClasses() lists are diagnostic only.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { collectModules, sourceTexts, readFingerprints, skinDirs } from './modules.mjs'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const [, , classFile, flag] = process.argv
if (!classFile || (flag && flag !== '--write')) throw new Error('Usage: node scripts/rehash.mjs styles.json [--write]')
const raw = fs.readFileSync(classFile, 'utf8').replace(/^\uFEFF/, '').trim()
const sources = raw.startsWith('{') ? JSON.parse(raw) : null
if (sources && Object.values(sources).some(v => !Array.isArray(v) || v.some(s => typeof s !== 'string'))) {
  throw new Error('Expected a class to stylesheet paths map from __rhineStyles()')
}
const classes = sources ? Object.keys(sources) : raw.split(/\s+/)
const { indexClasses, planRehash, applyRenames } = new Function(
  'SELECTORS', 'window', fs.readFileSync(path.join(root, 'core', 'resolve.js'), 'utf8')
    + '\nreturn { indexClasses, planRehash, applyRenames }',
)({}, {})

const before = readFingerprints(root)
const texts = await sourceTexts(root)
const modules = collectModules(texts, before)
const index = indexClasses(classes, sources || {})
const plan = planRehash(modules, index)
console.log(Object.keys(modules).length, 'modules ·', plan.ok.length, 'ok ·', Object.keys(plan.renames).length,
  'renamed ·', plan.stale.length, 'stale ·', plan.pending.length, 'unloaded ·', plan.missing.length, 'missing parts')
for (const [ref, to] of Object.entries(plan.renames)) console.log('  rename', ref, '→', to)
for (const key of ['stale', 'pending', 'ambiguous', 'missing']) if (plan[key].length) console.log(key, plan[key].join(' '))
const incomplete = plan.stale.length || plan.pending.length || plan.missing.length
if (incomplete) process.exitCode = 1
if (flag === '--write') {
  if (incomplete || !sources) throw new Error('Write refused. Resolve missing or ambiguous parts and use a complete __rhineStyles() export.')
  const after = collectModules(texts.map(s => applyRenames(s, plan.renames)))
  const fp = {}
  for (const [ref, m] of Object.entries(after)) {
    const record = index.get(ref)
    if (record?.sources.size !== 1) throw new Error('Missing or conflicting stylesheet source for ' + ref)
    const [source] = record.sources
    if (m.used.some(p => !sources[ref + '_' + p]?.includes(source))) throw new Error('Unknown part in ' + ref)
    fp[ref] = { source, parts: [...record.parts].sort() }
  }
  // A partial capture must never erase a fingerprint, even for unused parts.
  for (const [ref, prev] of Object.entries(before)) {
    const target = plan.renames[ref] || ref
    const record = fp[target]
    if (!record || (prev.source && prev.source !== record.source) ||
        (Array.isArray(prev) ? prev : prev.parts).some(p => !record.parts.includes(p))) {
      throw new Error('Review missing fingerprint parts or removed module manually: ' + ref)
    }
  }
  const files = [
    path.join(root, 'core', 'selectors.mjs'),
    ...skinDirs(root).flatMap(s => fs.readdirSync(path.join(s, 'css')).filter(f => f.endsWith('.css')).map(f => path.join(s, 'css', f))),
  ]
  const changes = new Map(files.map(file => [file, applyRenames(fs.readFileSync(file, 'utf8'), plan.renames)]))
  changes.set(path.join(root, 'core', 'fingerprints.json'), JSON.stringify(fp, null, 1) + '\n')
  const originals = new Map()
  const pending = []
  try {
    for (const [file, data] of changes) {
      const original = fs.readFileSync(file, 'utf8')
      if (data === original) continue
      const tmp = file + '.rehash-' + process.pid
      fs.writeFileSync(tmp, data, { flag: 'wx' })
      pending.push({ file, tmp, original })
    }
    for (const { file, tmp, original } of pending) {
      fs.renameSync(tmp, file)
      originals.set(file, original)
      console.log('wrote', path.relative(root, file))
    }
  } catch (err) {
    for (const [file, original] of originals) fs.writeFileSync(file, original)
    throw err
  } finally {
    for (const { tmp } of pending) if (fs.existsSync(tmp)) fs.unlinkSync(tmp)
  }
}
