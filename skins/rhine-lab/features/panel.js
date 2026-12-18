/* DockKit follows a tab change. Also follow an already active tab when the
   user resizes its strip. Do not override manual horizontal scrolling. */
feature('panel', () => {
  const strips = new Set()
  const resize = new ResizeObserver(entries => {
    for (const { target: box } of entries) {
      if (!box.clientWidth || box.scrollWidth <= box.clientWidth) continue
      const tab = box.querySelector('[data-dockkit-tab][aria-selected="true"]')
      if (!tab) continue
      const frame = box.getBoundingClientRect()
      const rect = tab.getBoundingClientRect()
      const pad = Math.max(0, Math.min(24, (frame.width - rect.width) / 2))
      const start = rect.left - frame.left - pad
      const end = rect.right - frame.right + pad
      const dx = start < 0 ? start : end > 0 ? end : 0
      if (Math.abs(dx) > 0.5) box.scrollBy({ left: dx, behavior: 'instant' })
    }
  })
  const strip = '[data-dockkit-strip-tabs]'
  function track(node) {
    if (strips.has(node)) return
    strips.add(node)
    resize.observe(node)
  }
  const changes = new MutationObserver(records => {
    for (const box of strips) if (!box.isConnected) {
      resize.unobserve(box)
      strips.delete(box)
    }
    for (const record of records) for (const node of record.addedNodes) {
      if (node.nodeType !== 1) continue
      if (node.matches(strip)) track(node)
      else node.querySelectorAll(strip).forEach(track)
    }
  })
  // Features may start before the DSH layout mounts. Watch only the right
  // column once present and follow replacement of the frame or column.
  let column = null
  function mount() {
    const next = document.querySelector('[data-rightbar-col]')
    if (next === column && column?.isConnected) return
    column = next
    shell.disconnect()
    changes.disconnect()
    resize.disconnect()
    strips.clear()
    if (!column) {
      shell.observe(document.body, { childList: true, subtree: true })
      return
    }
    column.querySelectorAll(strip).forEach(track)
    changes.observe(column, { childList: true, subtree: true })
    for (let parent = column.parentElement; parent; parent = parent.parentElement) {
      shell.observe(parent, { childList: true })
      if (parent === document.body) break
    }
  }
  const shell = new MutationObserver(() => { if (!column?.isConnected) mount() })
  mount()
  return () => {
    shell.disconnect()
    changes.disconnect()
    resize.disconnect()
    strips.clear()
  }
})
