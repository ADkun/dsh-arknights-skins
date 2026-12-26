/* Shared vocabulary for tooling: DSH scoped class tokens and the skin's semantic targets.
   Runtime copy lives in core/resolve.js (bundled by itself); build, check and tests use this. */
export const QUALIFIED = /^rl:([a-z0-9-]+\/[A-Za-z][\w-]*)\.([A-Za-z]\w*)$/
export const HASHED = /^(_[0-9][\w-]{5}|[\w-]{6})_([A-Za-z]\w*)$/
export const shortPackage = (name) => name.replace(/^@[^/]+\//, '').replace(/^dsh-(?:client-)?/, '')
export const moduleKey = (plugin, cssPath) => shortPackage(plugin) + '/' + cssPath.slice(cssPath.lastIndexOf('/') + 1, -'.module.css'.length)

/* Every [class~="…"] value in a text, with its semantic target when it has one. */
export function classesIn(text) {
  const out = []
  for (const [, value] of text.matchAll(/\[class~="([^"]+)"\]/g)) {
    const match = QUALIFIED.exec(value)
    out.push({ value, module: match?.[1] ?? null, part: match?.[2] ?? null, ref: match ? match[1] + '.' + match[2] : null })
  }
  return out
}
