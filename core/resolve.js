/* DSH CSS Modules scope every local class as <build-hash>_<part>. The hash is a build
   artifact that changes with every DSH release; the part name belongs to the component.
   Skin sources never contain a hash. They name a target [class~="rl:package/Sheet.part"],
   where package is the DSH package (ui-primitives) and Sheet its stylesheet file name
   (Modal.module.css → Modal). At runtime this resolver reads the DSH stylesheets already
   loaded in the page and fills in the real tokens for the running build, so one skin build
   follows every DSH build. It runs again whenever DSH adds or replaces a stylesheet. */
const MODULE_CLASS = /^(_[0-9][\w-]{5}|[\w-]{6})_([A-Za-z]\w*)$/
const SLOT = /\[class~="rl:([a-z0-9-]+\/[A-Za-z][\w-]*)\.([A-Za-z]\w*)"\]/g
const shortPackage = (name) => name.replace(/^@[^/]+\//, '').replace(/^dsh-(?:client-)?/, '')
const CLASS_TOKEN = /\.((?:\\[0-9a-fA-F]{1,6}[ \t]?|\\[^0-9a-fA-F]|[\w-])+)/g
const unescapeCss = (s) => s.replace(/\\([0-9a-fA-F]{1,6})[ \t]?|\\(.)/g, (_, hex, ch) => (hex ? String.fromCodePoint(parseInt(hex, 16)) : ch))
function classesInSelector(text, out) {
  for (const m of text.matchAll(CLASS_TOKEN)) out.add(m[1].includes('\\') ? unescapeCss(m[1]) : m[1])
}

/* The live DSH modules: package/Sheet → part name → the class tokens that sheet actually defines. */
function readModules(document, ownPackage) {
  const modules = new Map()
  for (const sheet of document.styleSheets) {
    const { plugin, path } = sheet.ownerNode?.dataset || {}
    if (!plugin || !path || plugin === ownPackage) continue
    const file = path.slice(path.lastIndexOf('/') + 1)
    if (!file.endsWith('.module.css')) continue
    const names = new Set()
    const walk = (rules) => {
      for (const r of rules) {
        if (r.cssRules) walk(r.cssRules)
        if (r.selectorText) classesInSelector(r.selectorText, names)
      }
    }
    try { walk(sheet.cssRules) } catch { continue }
    const name = shortPackage(plugin) + '/' + file.slice(0, -'.module.css'.length)
    let mod = modules.get(name)
    if (!mod) modules.set(name, (mod = new Map()))
    for (const c of names) {
      const match = MODULE_CLASS.exec(c)
      if (!match) continue
      const part = match[2]
      let set = mod.get(part)
      if (!set) mod.set(part, (set = new Set()))
      set.add(c)
    }
  }
  return modules
}
function toClassSelectors(text) {
  return text.replace(/\[class~="([^"\s]+)"\]/g, (_, c) => '.' + CSS.escape(c))
}

/* Rule buckets, the second half: Blink files a rule under its subject's id / class / tag, but a subject that
   starts with an :is() list (`$S :is(.a, .b)::after`, from :is(@@x, @@y) or a multi-class @@ part) goes to
   the universal bucket and is tried on every element at every recalc. Selector stats on a session switch put
   these at ~60% of the skin's matching time. Such lists are written out as separate selectors when the
   meaning is kept:
   - an argument with a combinator only when the prefix ends in body + descendant (everything is inside body);
   - arguments below the list's specificity are padded with :not() of a name that never matches;
   - every argument needs a class, id or tag to be bucketed by; otherwise the rule is left alone;
   - an expansion the engine rejects falls back to the original (a plain list drops whole, :is() forgives). */
const SEL_SCAN = (s, fn) => {
  /* Calls fn(i, ch, depth) for characters outside strings; depth counts () and []. */
  let depth = 0
  let quote = ''
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]
    if (quote) {
      if (ch === '\\') i++
      else if (ch === quote) quote = ''
      continue
    }
    if (ch === '\\') {
      i++
      continue
    }
    if (ch === '"' || ch === "'") quote = ch
    else if (ch === '(' || ch === '[') depth++
    else if (ch === ')' || ch === ']') depth--
    else if (fn(i, ch, depth) === false) return i
  }
  return -1
}
const splitTop = (s) => {
  const out = []
  let from = 0
  SEL_SCAN(s, (i, ch, d) => {
    if (ch === ',' && d === 0) {
      out.push(s.slice(from, i).trim())
      from = i + 1
    }
  })
  out.push(s.slice(from).trim())
  return out
}
/* Index of the subject compound (after the last top-level combinator). */
const subjectAt = (s) => {
  let at = 0
  SEL_SCAN(s, (i, ch, d) => {
    if (d === 0 && (ch === ' ' || ch === '>' || ch === '+' || ch === '~')) at = i + 1
  })
  return at
}
function specificity(s) {
  const sp = [0, 0, 0]
  const add = (v) => v.forEach((n, k) => (sp[k] += n))
  const re = /::?[\w-]+(?:\((?:[^()]|\([^()]*\))*\))?|#[\w-]+|\.(?:\\.|[\w-])+|\[[^\]]*\]|\*|[a-zA-Z][\w-]*/g
  for (const [tok] of s.matchAll(re)) {
    const fn = /^:(is|not|has|where)\((.*)\)$/s.exec(tok)
    if (fn) {
      if (fn[1] !== 'where') {
        const each = splitTop(fn[2]).map(specificity)
        add(each.reduce((a, b) => (cmpSpec(b, a) > 0 ? b : a), [0, 0, 0]))
      }
    } else if (tok.startsWith('::')) sp[2]++
    else if (tok[0] === '#') sp[0]++
    else if (tok[0] === '.' || tok[0] === '[' || tok[0] === ':') sp[1]++
    else if (tok !== '*') sp[2]++
  }
  return sp
}
const cmpSpec = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]
const bucketable = (arg) => /^[\w#.-]/.test(arg.slice(subjectAt(arg)))
const validSelector = (s) => typeof CSS === 'undefined' || !CSS.supports || CSS.supports(`selector(${s})`)
function expandSubject(sel) {
  const at = subjectAt(sel)
  const subject = sel.slice(at)
  if (!subject.startsWith(':is(')) return [sel]
  /* The paren that closes the list. */
  let depth = 0
  let end = -1
  for (let i = 3, q = ''; i < subject.length; i++) {
    const ch = subject[i]
    if (q) {
      if (ch === '\\') i++
      else if (ch === q) q = ''
    } else if (ch === '"' || ch === "'") q = ch
    else if (ch === '\\') i++
    else if (ch === '(') depth++
    else if (ch === ')' && --depth === 0) {
      end = i
      break
    }
  }
  if (end < 0) return [sel]
  const args = splitTop(subject.slice(4, end))
  if (args.length < 2 || !args.every(bucketable)) return [sel]
  const prefix = sel.slice(0, at)
  const rest = subject.slice(end + 1)
  const complexOk = /(^|[\s>+~])body(\[[^\]]*\])*\s+$/.test(prefix) && !/[>+~]\s*$/.test(prefix)
  if (!complexOk && args.some((a) => subjectAt(a) > 0)) return [sel]
  const specs = args.map(specificity)
  const top = specs.reduce((a, b) => (cmpSpec(b, a) > 0 ? b : a))
  const out = args.map((a, k) => {
    const pad = [':not(#rl-none)', ':not(.rl-none)', ':not(rl-none)'].map((p, c) => p.repeat(Math.max(0, top[c] - specs[k][c]))).join('')
    return prefix + a + pad + rest
  })
  return out.every(validSelector) ? out : [sel]
}
/* Rewrites the prelude of every style rule (not keyframes, not descriptor blocks). */
function splitSubjectIs(text) {
  let out = ''
  let from = 0
  const stack = []
  let quote = ''
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quote) {
      if (ch === '\\') i++
      else if (ch === quote) quote = ''
      continue
    }
    if (ch === '"' || ch === "'") quote = ch
    else if (ch === '/' && text[i + 1] === '*') i = text.indexOf('*/', i + 2) + 1 || text.length
    else if (ch === ';' && stack.at(-1) !== 'decl') {
      out += text.slice(from, i + 1)
      from = i + 1
    } else if (ch === '{') {
      const prelude = text.slice(from, i)
      const head = prelude.trim()
      const top = stack.at(-1)
      if (head.startsWith('@')) {
        stack.push(/^@(media|supports|container|layer|scope|document)\b/.test(head) ? 'group' : /^@(-webkit-)?keyframes\b/.test(head) ? 'frames' : 'decl')
        out += prelude + '{'
      } else if (top === 'frames' || top === 'decl') {
        stack.push('decl')
        out += prelude + '{'
      } else {
        stack.push('decl')
        const lead = prelude.slice(0, prelude.length - prelude.trimStart().length)
        out += lead + splitTop(head.replace(/\/\*[\s\S]*?\*\//g, '').trim()).flatMap(expandSubject).join(', ') + ' {'
      }
      from = i + 1
    } else if (ch === '}') {
      stack.pop()
      out += text.slice(from, i + 1)
      from = i + 1
    }
  }
  return out + text.slice(from)
}

/* Resolve the skin's semantic targets against the DSH build that is actually on the page. */
const resolver = (() => {
  const TEMPLATES = Object.fromEntries(Object.entries(SELECTORS).map(([k, v]) => [k, v.s]))
  const USED = new Set()
  for (const text of [...Object.values(TEMPLATES), SKIN_CSS]) for (const m of text.matchAll(SLOT)) USED.add(m[1] + '.' + m[2])
  const fill = (text) => text.replace(SLOT, (slot, name, part) => {
    const token = resolved.get(name + '.' + part)
    return token ? '[class~="' + token + '"]' : slot
  })
  let resolved = new Map()
  let report = { pending: [], stale: [], ambiguous: [] }
  let cssText = ''
  let initialized = false
  const listeners = new Set()

  function run() {
    const modules = readModules(document, PKG)
    const next = new Map()
    const pending = []
    const stale = []
    const ambiguous = []
    for (const ref of USED) {
      const dot = ref.indexOf('.')
      const mod = modules.get(ref.slice(0, dot))
      if (!mod) { pending.push(ref); continue }
      const set = mod.get(ref.slice(dot + 1))
      if (!set) stale.push(ref)
      else if (set.size > 1) ambiguous.push(ref)
      else next.set(ref, [...set][0])
    }
    const nextReport = { pending, stale, ambiguous }
    const tokensChanged = !initialized || next.size !== resolved.size || [...next].some(([k, v]) => resolved.get(k) !== v)
    const stateChanged = tokensChanged || JSON.stringify(nextReport) !== JSON.stringify(report)
    report = nextReport
    if (tokensChanged) {
      resolved = next
      cssText = splitSubjectIs(toClassSelectors(fill(SKIN_CSS)))
      for (const [k, template] of Object.entries(TEMPLATES)) SELECTORS[k].s = fill(template)
    }
    initialized = true
    const css = tokensChanged ? cssText : null
    if (stateChanged) {
      for (const listener of [...listeners]) {
        try { listener() } catch (err) { console.error('[rhine-os] resolver listener failed', err) }
      }
    }
    return { css, stateChanged }
  }

  const state = () => ({ resolved: Object.fromEntries(resolved), pending: [...report.pending], stale: [...report.stale], ambiguous: [...report.ambiguous] })
  window.__rhineResolved = state
  function subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }
  function dispose() {
    if (window.__rhineResolved === state) delete window.__rhineResolved
  }
  return { dispose, run, state, subscribe }
})()
