/* Selector self-check. DSH class names carry build hashes, so a DSH update can silently
   break any selector. Each context whose probe is on screen checks its entries: required
   entries missing in a live context are reported; optional ones (states that need a specific
   moment, e.g. a pending approval) are only recorded once seen. Results: window.__rhineSelfCheck()
   and the skin settings page.
   Cost: a missing selector is a full-document scan, and a long transcript has thousands of
   elements. Cache hits until the next stylesheet revision or explicit fresh scan.
   Background passes run in idle time, a short slice at a time. */
const selfCheck = (() => {
  const status = {} // name -> 'ok' | 'miss' | 'unseen' | 'idle'
  const suspect = new Set() // missing once; reported only if still missing on the next pass (views mount in steps)
  const listeners = new Set()
  const names = Object.keys(SELECTORS)
  for (const name of names) status[name] = SELECTORS[name].opt ? 'unseen' : 'idle'

  /* Context probes, looked up on first use in a pass (an absent context's probe is a full-document miss). */
  function liveContexts() {
    const cache = {}
    return new Proxy(cache, {
      get: (_, ctx) => (ctx in cache ? cache[ctx] : (cache[ctx] = CONTEXTS[ctx] ? document.querySelector(SELECTORS[CONTEXTS[ctx]].s) !== null : false)),
    })
  }

  /* One entry; returns true when its status changed. */
  function check(name, live) {
    if (status[name] === 'ok') return false
    const e = SELECTORS[name]
    if (!live[e.ctx || 'app']) {
      suspect.delete(name)
      return false
    }
    const hit = document.querySelector(e.s) !== null
    if (hit) suspect.delete(name)
    else if (!e.opt && !suspect.has(name)) {
      suspect.add(name)
      return false
    }
    const next = hit ? 'ok' : e.opt ? 'unseen' : 'miss'
    if (next === status[name]) return false
    if (next === 'miss') console.warn(`[rhine-os] selector missing: ${name} → ${e.s}`)
    status[name] = next
    return true
  }

  /* Full pass, synchronous (settings page, console). */
  function run() {
    const live = liveContexts()
    let changed = false
    for (const name of names) changed = check(name, live) || changed
    if (changed) listeners.forEach((fn) => fn())
  }

  /* Background pass: resumes where the last idle slice stopped. */
  let cursor = 0
  let live = null
  function slice(deadline) {
    if (cursor === 0) live = liveContexts()
    let changed = false
    /* A timed-out callback (page never idle, e.g. while streaming) still advances a few entries. */
    const until = performance.now() + 6
    for (let n = 0; cursor < names.length && performance.now() < until && (deadline.timeRemaining() > 2 || (deadline.didTimeout && n < 4)); n++) changed = check(names[cursor++], live) || changed
    if (cursor >= names.length) cursor = 0
    if (changed) listeners.forEach((fn) => fn())
  }

  function summary() {
    const out = { ok: [], miss: [], unseen: [], idle: [] }
    for (const [name, st] of Object.entries(status)) out[st].push(name)
    /* Module hashes (core/resolve.js): remapped after a DSH update, or not found at all. */
    const plan = rehash.state()
    out.renamed = Object.entries(plan.renames).map(([from, to]) => `${from}→${to}`)
    out.stale = [...plan.stale, ...plan.missing]
    out.pending = plan.pending
    out.ambiguous = plan.ambiguous
    return out
  }

  function reset() {
    suspect.clear()
    cursor = 0
    for (const name of names) status[name] = SELECTORS[name].opt ? 'unseen' : 'idle'
    listeners.forEach(fn => fn())
  }

  function start() {
    reset()
    let idle = 0
    /* A slice every few seconds, at most ~6ms each: a full pass takes a while, which is fine for a diagnostic. */
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible' && !idle) idle = window.requestIdleCallback((d) => ((idle = 0), slice(d)), { timeout: 10000 })
    }, 3000)
    window.__rhineSelfCheck = (fresh = false) => {
      if (fresh) { reset(); run() }
      run()
      return summary()
    }
    return () => {
      clearInterval(timer)
      if (idle) window.cancelIdleCallback(idle)
      delete window.__rhineSelfCheck
    }
  }

  return {
    start,
    reset,
    run,
    summary,
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
  }
})()
