/* Plugin entry: token layer, stylesheet, body marker, features, slots and the settings section. */
/* Run fn(active) now and on every store change; fn returns a disposer for the active phase. */
/* Every active phase of this copy of the module, so a newer copy can shut it down (see apply()). */
const LIVE = new Set()
function whileActive(ctx, label, start) {
  ctx.effect(() => {
    let stop = null
    const sync = () => {
      if (isActive() && !stop) stop = start() || (() => {})
      else if (!isActive() && stop) {
        stop()
        stop = null
      }
    }
    sync()
    const off = store.subscribe(sync)
    const kill = () => {
      LIVE.delete(kill)
      off()
      if (stop) stop()
      stop = null
    }
    LIVE.add(kill)
    return kill
  }, label)
}

function apply(ctx) {
  /* A live reload can bring a new copy of this module up before (or without) disposing the old one, whose
     observers would keep placing their own overlay nodes (two sidebar edge lines). The newest copy shuts
     every older one down first; a properly disposed copy has nothing left to stop. */
  try {
    window.__rhineKill?.()
  } catch (err) {
    console.error('[rhine-os] stopping the previous copy failed', err)
  }
  window.__rhineKill = () => [...LIVE].forEach((kill) => kill())
  ctx.effect(() => ctx.locale.register(NS, { zh: ZH, en: EN }), 'rhine-os: dictionaries')
  const t = ctx.locale.bind(NS)
  const theme = ctx.theme

  // Appearance remains owned by DSH across enable, disable and reload.
  const api = {
    enable() {
      store.set({ active: SKIN_ID })
    },
    disable() {
      store.set({ active: null })
    },
    set: (patch) => store.set(patch),
  }

  /* Tokens, stylesheet and the body marker. */
  whileActive(ctx, 'rhine-os: skin layer', () => {
    const offFonts = installStyle('rhine-os/fonts', FONT_CSS)
    /* Hash re-resolution (core/resolve.js): now, and again when DSH adds stylesheets. */
    rehash.run()
    /* Gated blocks (splitGates, core.js): each in its own sheet, media "not all" unless its condition holds. */
    const GATES = {
      booting: () => document.documentElement.classList.contains('rl-booting'),
      still: () => document.body.hasAttribute('data-rl-still'),
    }
    let gateTags = []
    const syncGates = () => {
      for (const tag of gateTags) {
        const media = GATES[tag.dataset.gate]?.() ? 'all' : 'not all'
        if (tag.media !== media) tag.media = media
      }
    }
    const installCss = () => {
      const { main, gates } = splitGates(rehash.css())
      const offMain = installStyle('rhine-os/style', main)
      const offGates = Object.entries(gates).map(([name, text]) => installStyle('rhine-os/gate-' + name, text))
      gateTags = Object.keys(gates).map((name) => document.getElementById('rhine-os/gate-' + name))
      for (const tag of gateTags) tag.dataset.gate = tag.id.slice('rhine-os/gate-'.length)
      syncGates()
      return () => {
        offMain()
        offGates.forEach((off) => off())
        gateTags = []
      }
    }
    let offCss = installCss()
    const htmlMo = new MutationObserver(syncGates)
    htmlMo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    let pending = 0
    const sheets = new MutationObserver(records => {
      const externalSheet = node => node?.nodeType === 1 && node.matches('style, link[rel="stylesheet"]') && node.dataset.plugin !== PKG
      const touched = records.some(r => externalSheet(r.target) || externalSheet(r.target.parentElement)
        || [...r.addedNodes, ...r.removedNodes].some(externalSheet))
      if (!touched) return
      clearTimeout(pending)
      pending = setTimeout(() => {
        const revision = rehash.revision()
        if (rehash.run()) {
          offCss()
          offCss = installCss()
        }
        if (revision !== rehash.revision()) selfCheck.reset()
      }, 250)
    })
    sheets.observe(document.head, { childList: true, characterData: true, subtree: true })
    const skin = activeSkin()
    const offTokens = theme.overrideTokens(PKG, SKIN_DEFS[skin].tokens)
    document.body.dataset.dshSkin = skin
    const syncStill = () => {
      if (store.get().still) document.body.dataset.rlStill = ''
      else delete document.body.dataset.rlStill
      syncGates()
    }
    syncStill()
    const offStill = store.subscribe(syncStill)
    return () => {
      sheets.disconnect()
      htmlMo.disconnect()
      clearTimeout(pending)
      offStill()
      delete document.body.dataset.rlStill
      offTokens()
      offCss()
      offFonts()
      delete document.body.dataset.dshSkin
    }
  })

  /* Page scripts and the selector self-check. */
  whileActive(ctx, 'rhine-os: features', () => {
    const stops = [selfCheck.start()]
    const skin = activeSkin()
    for (const f of FEATURES) {
      if (f.skin && f.skin !== skin) continue
      try {
        const stop = f.start({ ctx, t, api })
        if (stop) stops.push(stop)
      } catch (err) {
        console.error(`[rhine-os] feature ${f.id} failed`, err)
      }
    }
    /* Each feature's disposer on its own: one that throws must not leave the rest running. */
    return () =>
      stops.reverse().forEach((stop) => {
        try {
          stop()
        } catch (err) {
          console.error('[rhine-os] feature cleanup failed', err)
        }
      })
  })

  /* Slot occupants (brand pieces etc.) mount only while the skin and its decoration are on. */
  ctx.effect(() => {
    let disposers = []
    let mounted = false
    const sync = () => {
      const want = isActive() && store.get().decor
      if (want === mounted) return
      mounted = want
      if (want) disposers = SLOTS.filter(([, , , skin]) => !skin || skin === activeSkin()).map(([slot, options, Component]) => ctx.slots.inject(slot, () => ctx.slots.register(options, Component)))
      else {
        disposers.forEach((d) => d())
        disposers = []
      }
    }
    sync()
    const off = store.subscribe(sync)
    return () => {
      off()
      disposers.forEach((d) => d())
    }
  }, 'rhine-os: slots')

  /* The settings page's own sheet stays on even while the skin is off. */
  ctx.effect(() => installStyle('rhine-os/page', FONT_CSS + PAGE_CSS), 'rhine-os: settings page style')

  ctx.slots.inject('settings.section', () =>
    ctx.slots.register(
      { name: 'settings.section', id: 'arknights-skins', order: 70, label: () => t('nav'), locale: NS, inject: () => ({ t, api }) },
      SettingsPage,
    ),
  )
}
