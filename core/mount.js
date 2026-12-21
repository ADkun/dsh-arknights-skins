/* The host contributes its boot API even with the intro turned off. In a
   separate script realm, use the renderer's frame-wide slot to locate the
   mounted page. This slot stays present with the sidebar or decoration off. */
function apply(ctx) {
  const mount = (page) => {
    const view = page.defaultView
    if (!view) return
    // Hot reload can start a replacement before disposing the old plugin.
    view.__rhineKill?.()
    const dispose = ctx.effect(function* () {
      const attach = createSkin(page)
      yield* attach(ctx)
    }, 'rhine-os: document')
    const stop = () => {
      if (view.__rhineKill === stop) delete view.__rhineKill
      void dispose()
    }
    view.__rhineKill = stop
    return stop
  }

  // Ordinary Web and desktop clients can install styles before React mounts.
  if (window.__rhineBoot) {
    ctx.effect(() => mount(document), 'rhine-os: host page')
    return
  }

  const React = require('react')
  function SkinMount() {
    const ref = React.useRef(null)
    React.useLayoutEffect(() => {
      const page = ref.current?.ownerDocument
      if (page) return mount(page)
    }, [])
    return React.createElement('template', { ref })
  }
  ctx.slots.inject('shell.overlay', () =>
    ctx.slots.register({ name: 'shell.overlay', id: PKG + '.mount' }, SkinMount),
  )
}
