// node scripts/check.mjs [@deepseek-ai packages dir | @deepseek-ai/dsh package dir]
// Audits the skin's semantic targets (rl:package/Sheet.part) against the CSS modules built into an
// installed DSH. Read-only: it reports missing modules or parts so a structural DSH change
// can be reviewed. Hash-only changes need no work; the runtime resolves them.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { moduleKey, classesIn } from './semantic.mjs'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const arg = process.argv[2]
if (!arg) {
  console.error('Usage: node scripts/check.mjs <@deepseek-ai packages dir | @deepseek-ai/dsh package dir>')
  process.exit(2)
}
const hasPackages = (dir) => fs.existsSync(dir) && fs.statSync(dir).isDirectory() && fs.readdirSync(dir).some((name) => name.startsWith('dsh-client-ui-'))
const packages = [arg, path.join(arg, 'node_modules', '@deepseek-ai'), path.join(arg, 'node_modules', '@deepseek-ai', 'dsh', 'node_modules', '@deepseek-ai')].find(hasPackages)
if (!packages) {
  console.error('No DSH packages found under ' + arg)
  process.exit(2)
}

const registry = new Map() // package/Sheet → part → Set(class token)
const css = /"([^"]+\.module\.css)":\{text:context=>\x60([\s\S]*?)\x60\}/g
for (const pkg of fs.readdirSync(packages).sort()) {
  const lib = path.join(packages, pkg, 'lib')
  if (!fs.existsSync(lib)) continue
  for (const file of fs.readdirSync(lib).filter((f) => f.endsWith('.js'))) {
    const source = fs.readFileSync(path.join(lib, file), 'utf8')
    if (!source.includes('.module.css')) continue
    for (const [, cssPath, sheet] of source.matchAll(css)) {
      const name = moduleKey(pkg, cssPath)
      let parts = registry.get(name)
      if (!parts) registry.set(name, (parts = new Map()))
      for (const [, token, part] of sheet.matchAll(/\.((?:_[0-9][\w-]{5}|[\w-]{6})_([A-Za-z]\w*))/g)) {
        let set = parts.get(part)
        if (!set) parts.set(part, (set = new Set()))
        set.add(token)
      }
    }
  }
}

const { SELECTORS } = await import(pathToFileURL(path.join(root, 'core', 'selectors.mjs')).href)
const skinCssDir = path.join(root, 'skins', 'rhine-lab', 'css')
const texts = [
  ...Object.entries(SELECTORS).map(([name, entry]) => ['selector ' + name, entry.s]),
  ...fs.readdirSync(skinCssDir).filter((f) => f.endsWith('.css')).sort().map((f) => ['css/' + f, fs.readFileSync(path.join(skinCssDir, f), 'utf8')]),
]
const where = new Map()
for (const [label, text] of texts) for (const { ref } of classesIn(text)) if (ref) {
  if (!where.has(ref)) where.set(ref, [])
  if (!where.get(ref).includes(label)) where.get(ref).push(label)
}

const missingModules = new Map()
const missingParts = new Map()
const ambiguous = new Map()
for (const ref of [...where.keys()].sort()) {
  const dot = ref.indexOf('.')
  const parts = registry.get(ref.slice(0, dot))
  if (!parts) missingModules.set(ref, where.get(ref))
  else {
    const set = parts.get(ref.slice(dot + 1))
    if (!set) missingParts.set(ref, where.get(ref))
    else if (set.size > 1) ambiguous.set(ref, [...set])
  }
}
console.log('DSH packages: ' + packages)
console.log(registry.size + ' stylesheets · ' + where.size + ' semantic targets · ' + (where.size - missingModules.size - missingParts.size - ambiguous.size) + ' resolved')
for (const [title, list] of [['missing module', missingModules], ['missing part', missingParts], ['ambiguous', ambiguous]]) {
  for (const [ref, detail] of list) console.log('  ' + title + ': ' + ref + '  (' + (Array.isArray(detail) ? detail.join(', ') : detail.slice(0, 3).join(', ')) + ')')
}
if (missingModules.size || missingParts.size || ambiguous.size) process.exit(1)
