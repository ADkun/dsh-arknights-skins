// Build and offline tooling share the same inventory of used parts and full reference fingerprints.
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

export function collectModules(texts, fingerprints = {}) {
  const used = new Map()
  for (const text of texts) {
    if (/\[class\*="_[a-zA-Z0-9]+_[a-z0-9]{5}"\]/.test(text)) throw new Error('Legacy class selector in DSH 0.3 sources')
    for (const [, value] of text.matchAll(/\[class~="([^"]+)"\]/g)) {
      const match = /^(_[0-9][\w-]{5}|[\w-]{6})_([A-Za-z]\w*)$/.exec(value)
      if (!match) throw new Error('Unrecognized module token: ' + value)
      const [, ref, part] = match
      if (!used.has(ref)) used.set(ref, new Set())
      used.get(ref).add(part)
    }
  }
  return Object.fromEntries([...used.keys()].sort().map(ref => {
    const fp = fingerprints[ref]
    const parts = Array.isArray(fp) ? fp : fp?.parts || []
    const names = [...used.get(ref)].sort()
    return [ref, { source: fp?.source, used: names, parts: [...new Set([...names, ...parts])].sort() }]
  }))
}


/* Every skin's directory (skins/<id> with a skin.json). */
export function skinDirs(root) {
  const dir = path.join(root, 'skins')
  return fs.readdirSync(dir).sort().map((d) => path.join(dir, d)).filter((d) => fs.existsSync(path.join(d, 'skin.json')))
}

/* Every text the build reads for selectors: the table and every skin's stylesheets. */
export async function sourceTexts(root) {
  const { SELECTORS } = await import(pathToFileURL(path.join(root, 'core', 'selectors.mjs')).href + '?t=' + Date.now())
  const css = skinDirs(root).flatMap((d) => {
    const c = path.join(d, 'css')
    return fs.readdirSync(c).filter((f) => f.endsWith('.css')).map((f) => fs.readFileSync(path.join(c, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''))
  })
  return [...Object.values(SELECTORS).map((e) => e.s), ...css]
}

export function readFingerprints(root) {
  const file = path.join(root, 'core', 'fingerprints.json')
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}
}
