/* DSH 0.3 emits hash_part in both primitives and plugin stylesheets.
   Prefer the exact owning package/path to a guess based on common part names.
   The same planner runs in scripts/rehash.mjs and in the renderer. */
const CLASS_TOKEN = /\.((?:\\[0-9a-fA-F]{1,6}[ \t]?|\\[^0-9a-fA-F]|[\w-])+)/g
const unescapeCss = (s) => s.replace(/\\([0-9a-fA-F]{1,6})[ \t]?|\\(.)/g, (_, hex, ch) => (hex ? String.fromCodePoint(parseInt(hex, 16)) : ch))
function classesInSelector(text, out) {
  for (const m of text.matchAll(CLASS_TOKEN)) out.add(m[1].includes('\\') ? unescapeCss(m[1]) : m[1])
}

const MODULE_CLASS = /^(_[0-9][\w-]{5}|[\w-]{6})_([A-Za-z]\w*)$/

function indexClasses(classes, sources = {}) {
  const index = new Map()
  for (const c of classes) {
    const match = MODULE_CLASS.exec(c)
    if (!match) continue
    const [, hash, part] = match
    if (!index.has(hash)) index.set(hash, { parts: new Set(), sources: new Set() })
    const record = index.get(hash)
    record.parts.add(part)
    for (const source of sources[c] || []) record.sources.add(source)
  }
  return index
}

function planRehash(modules, index) {
  const plan = { renames: {}, stale: [], ok: [], missing: [], ambiguous: [], pending: [] }
  const knownOrigins = [...index.values()].some(m => m.sources.size)
  const targets = new Map()
  for (const [ref, mod] of Object.entries(modules)) {
    const scoped = knownOrigins && mod.source
    const candidates = scoped ? [...index].filter(([, m]) => m.sources.has(mod.source)) : [...index]
    // Not installed or lazy. Never substitute an unrelated sheet just because it is already live.
    if (scoped && !candidates.length) {
      plan.pending.push(ref)
      continue
    }
    const rank = candidates.map(([h, m]) => [h, mod.parts.filter(p => m.parts.has(p)).length])
      .filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])
    const same = rank.find(([h]) => h === ref)
    const [best, second] = rank
    const minimum = mod.parts.length === 1 ? 1 : Math.max(2, Math.ceil(mod.parts.length * 0.6))
    if (!same && (!best || best[1] < minimum || second?.[1] === best[1])) {
      if (best && second?.[1] === best[1]) plan.ambiguous.push(ref)
      plan.stale.push(ref)
      continue
    }
    const target = (same || best)[0]
    if (!targets.has(target)) targets.set(target, [])
    targets.get(target).push(ref)
  }
  for (const [target, refs] of targets) {
    for (const ref of refs) {
      if (refs.length > 1 && ref !== target) {
        plan.stale.push(ref)
        plan.ambiguous.push(ref)
        continue
      }
      const missing = modules[ref].used.filter(p => !index.get(target).parts.has(p))
      for (const p of missing) plan.missing.push(target + '_' + p)
      if (target !== ref) plan.renames[ref] = target
      else if (!missing.length) plan.ok.push(ref)
    }
  }
  return plan
}

/* One pass, including a possible exchange of prefixes. Only replace exact class tokens. */
function applyRenames(text, renames) {
  return text.replace(/\[class~="([^"\s]+)"\]/g, (token, value) => {
    const m = MODULE_CLASS.exec(value)
    return m && Object.hasOwn(renames, m[1]) ? '[class~="' + renames[m[1]] + '_' + m[2] + '"]' : token
  })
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

/* Styles can arrive in batches or be replaced in place by DSH. Rebuild from the original selectors. */
const rehash = (() => {
  const REF = Object.fromEntries(Object.entries(SELECTORS).map(([k, v]) => [k, v.s]))
  let plan = planRehash({}, new Map())
  let revision = 0
  let initialized = false
  function snapshot() {
    const result = Object.create(null)
    for (const sheet of document.styleSheets) {
      const { plugin, path } = sheet.ownerNode?.dataset || {}
      if (plugin === PKG) continue
      const source = plugin && path ? plugin + '/' + path : ''
      const names = new Set()
      const walk = (rules) => {
        for (const r of rules) {
          if (r.cssRules) walk(r.cssRules)
          if (r.selectorText) classesInSelector(r.selectorText, names)
        }
      }
      try { walk(sheet.cssRules) } catch { continue }
      for (const c of names) {
        if (!MODULE_CLASS.test(c)) continue
        const origins = (result[c] ||= [])
        if (source && !origins.includes(source)) origins.push(source)
      }
    }
    return result
  }
  function run() {
    const sources = snapshot()
    const next = planRehash(MODULES, indexClasses(Object.keys(sources), sources))
    const changed = !initialized || JSON.stringify(next.renames) !== JSON.stringify(plan.renames)
    if (!initialized || JSON.stringify(next) !== JSON.stringify(plan)) revision++
    initialized = true
    plan = next
    if (changed) {
      for (const [k, s] of Object.entries(REF)) SELECTORS[k].s = toClassSelectors(applyRenames(s, plan.renames))
    }
    return changed
  }
  const classes = () => Object.keys(snapshot()).sort().join('\n')
  const styles = () => JSON.stringify(snapshot())
  window.__rhineClasses = classes
  window.__rhineStyles = styles
  function dispose() {
    if (window.__rhineClasses === classes) delete window.__rhineClasses
    if (window.__rhineStyles === styles) delete window.__rhineStyles
  }
  return { dispose, run, css: () => splitSubjectIs(toClassSelectors(applyRenames(SKIN_CSS, plan.renames))), state: () => plan, revision: () => revision }
})()
