/**
 * Host half of the Arknights skin bundle. The client module (client.js) owns rendering and tokens;
 * this half only contributes the boot overlay.
 *
 * DSH's own boot card is drawn by the shell before any client plugin runs, so the overlay has to
 * travel in the served document: `webserver/index-inject` collects index rows, which the web
 * carrier renders into index.html and the desktop carrier applies page-side before plugins load.
 * Two rows: a `style` (boot/page.css + the Montserrat subset as a data URI) and a body `script`
 * (boot/boot.js). The script reads the skin state from localStorage and does nothing when the skin
 * is off or the boot sequence is set to off. The boot screen belongs to a skin: skins/<id>/boot/
 * (Rhine Lab's, while the bundle has one skin).
 *
 * The files are read on every emit (one per served index), so editing a boot/ only needs a page
 * reload; editing this file needs a host restart.
 */
import { readFileSync } from 'node:fs'

const file = (p) => new URL(p, import.meta.url)
const BOOT = './skins/rhine-lab/boot/'
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s+/gm, '').replace(/\n{2,}/g, '\n')

let font = null
function fontFace() {
  font ??= readFileSync(file('./fonts/Montserrat-RL-subset.woff2')).toString('base64')
  return `@font-face{font-family:'RL Montserrat';font-weight:300 900;font-display:block;src:url(data:font/woff2;base64,${font}) format('woff2')}\n`
}

function rows() {
  /* Document part (host box, html.rl-booting, the font) as a style row; the overlay's own sheet travels in
     CONF.css and goes into its shadow root (boot.js), out of reach of DSH's universal :has() rules. */
  const css = fontFace() + strip(readFileSync(file(BOOT + 'page.css'), 'utf8'))
  const conf = JSON.stringify({ css: strip(readFileSync(file(BOOT + 'boot.css'), 'utf8')) }).replaceAll('<', '\\u003c')
  const js = `(function(CONF){${readFileSync(file(BOOT + 'boot.js'), 'utf8')}\n})(${conf})`
  return [
    { kind: 'style', text: css },
    { kind: 'script', placement: 'body', text: js },
  ]
}

export function apply(ctx) {
  ctx.on('webserver/index-inject', (table) => {
    try {
      table.push(...rows())
    } catch (error) {
      /* A missing asset must never break the served page; DSH's own boot card stays. */
      console.error('[arknights-skins] boot rows skipped:', error)
    }
  })
}
