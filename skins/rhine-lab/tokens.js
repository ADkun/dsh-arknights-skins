/* Token layer: DSH's --dsw-* variables mapped onto the RHINE OS palette.
   Paper and ink carry everything; orange is a marker (warning / attention), lime is "current / live".
   Applied through ctx.theme.overrideTokens, so values switch with DSH's own light / dark toggle. */
const PAL = {
  light: {
    paper0: '#E1DFDA', paper: '#E8E6E2', paper2: '#EFEDE9', sheet: '#F6F5F2', white: '#FFFFFF',
    ink: '#0A0908', ink2: '#3A3936', ink3: '#5F605D', ink4: '#9A9893', ink5: '#C9C7C2',
    orange: '#FF7B01', orangeInk: '#A04B00', hatch: '#F4E0C4', lime: '#A6DB24', limeInk: '#4E6A06',
    a: (x) => `rgba(10,9,8,${x})`,
  },
  dark: {
    paper0: '#0F0F0E', paper: '#151514', paper2: '#1A1A19', sheet: '#1F1F1E', white: '#262625',
    ink: '#DFDDD8', ink2: '#BDBBB6', ink3: '#8F8D88', ink4: '#62615D', ink5: '#353432',
    orange: '#FF8A1F', orangeInk: '#FF9A3D', hatch: '#3A2A18', lime: '#B4E83A', limeInk: '#B4E83A',
    a: (x) => `rgba(223,221,216,${x})`,
  },
}
const FONT_BODY = '"RL Inter", "Noto Sans SC", "Source Han Sans SC", "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", sans-serif'
const FONT_BRAND = '"RL Montserrat", "Noto Sans SC", "Microsoft YaHei UI", "Microsoft YaHei", sans-serif'
const FONT_CODE = '"Cascadia Code", "JetBrains Mono", "SF Mono", Consolas, monospace'

const TOKENS = (() => {
  const L = PAL.light
  const D = PAL.dark
  const both = (v) => ({ light: v, dark: v })
  /* f(palette) → value, evaluated for each scheme. */
  const t = (f) => ({ light: f(L, 'light'), dark: f(D, 'dark') })
  return {
    /* Surfaces: L0 paper, sheets for reading, paper-0 for pressed / inset fills. */
    '--dsw-alias-bg-base': t((p) => p.paper),
    '--dsw-alias-bg-layer-1': t((p) => p.sheet),
    '--dsw-alias-bg-layer-2': t((p, m) => (m === 'light' ? p.paper2 : p.white)),
    '--dsw-alias-bg-layer-3': t((p, m) => (m === 'light' ? p.paper0 : '#2C2C2A')),
    '--dsw-alias-bg-layer-4': t((p, m) => (m === 'light' ? p.paper0 : '#333331')),
    '--dsw-alias-bg-overlay': t((p) => p.sheet),
    '--dsw-alias-bg-module-platform': t((p) => p.paper2),
    '--dsw-alias-bg-multi-select': t((p) => p.a(0.08)),
    '--dsw-alias-bg-skeleton': t((p) => p.a(0.06)),
    '--dsw-alias-bg-document-preview': t((p) => p.paper2),
    '--dsw-alias-bg-document-selection': t((p) => p.a(0.16)),
    '--dsw-alias-bg-mask-1': { light: 'rgba(232,230,226,.42)', dark: 'rgba(3,3,3,.55)' },
    '--dsw-alias-bg-mask-2': { light: 'rgba(232,230,226,.24)', dark: 'rgba(3,3,3,.35)' },
    '--dsw-alias-bg-mask-3': { light: 'rgba(10,9,8,.42)', dark: 'rgba(0,0,0,.66)' },
    '--dsw-alias-bg-mask-photo': both('rgba(10,9,8,.9)'),
    '--dsw-alias-bg-mask-drop': { light: 'rgba(232,230,226,.82)', dark: 'rgba(7,7,7,.8)' },

    /* Hairlines are neutral ink; structure comes from 1px ink outlines drawn in the stylesheet. */
    '--dsw-alias-border-l1': t((p) => p.a(0.08)),
    '--dsw-alias-border-l2': t((p) => p.a(0.14)),
    '--dsw-alias-border-l2-darkmode-thin': t((p) => p.a(0.12)),
    '--dsw-alias-border-l3': t((p) => p.a(0.22)),
    '--dsw-alias-border-l4': t((p) => p.a(0.34)),
    '--dsw-alias-border-inverted': t((p, m) => (m === 'light' ? 'rgba(239,237,233,.24)' : 'rgba(26,26,25,.24)')),
    '--dsw-alias-border-inverted2': t((p, m) => (m === 'light' ? 'rgba(239,237,233,.38)' : 'rgba(26,26,25,.38)')),

    /* Black is the primary. Text on an ink fill is paper. */
    '--dsw-alias-brand-primary': t((p) => p.ink),
    '--dsw-alias-brand-primary-invert': t((p) => p.paper2),
    '--dsw-alias-brand-primary-new-colorprimary-new-color': t((p) => p.ink),
    '--dsw-alias-brand-text': t((p) => p.orangeInk),
    '--dsw-alias-button-primary-fill': t((p) => p.ink),
    '--dsw-alias-button-primary-hover': t((p) => p.ink2),
    '--dsw-alias-button-primary-dimmed': t((p) => p.ink5),
    '--dsw-alias-button-contrast-fill': t((p) => p.ink),
    '--dsw-alias-button-elevated-fill': t((p) => p.sheet),
    '--dsw-alias-button-floating-fill': t((p) => p.sheet),
    '--dsw-alias-button-floating-hover': t((p) => p.paper2),
    '--dsw-alias-button-ghost-active-border': t((p) => p.ink),
    '--dsw-alias-button-ghost-active-fill': t((p) => p.a(0.07)),
    '--dsw-alias-button-ghost-active-hover': t((p) => p.a(0.11)),
    '--dsw-alias-button-info-fill': t((p) => p.ink),
    '--dsw-alias-button-info-hover': t((p) => p.ink2),
    '--dsw-alias-button-tool-bar-fill': both('rgba(10,9,8,.62)'),
    '--dsw-alias-button-tool-bar-hover': both('rgba(10,9,8,.8)'),
    '--dsw-alias-button-tool-bar-fill-invisible': both('rgba(10,9,8,0)'),

    '--dsw-alias-interactive-bg-hover': t((p) => p.a(0.05)),
    '--dsw-alias-interactive-bg-active': t((p) => p.a(0.09)),
    '--dsw-alias-interactive-bg-hover-accent': t((p) => p.a(0.08)),
    '--dsw-alias-interactive-bg-hover-solid': t((p) => p.paper2),
    '--dsw-alias-interactive-bg-hover-danger': t((p, m) => (m === 'light' ? 'rgba(255,123,1,.12)' : 'rgba(255,138,31,.16)')),

    /* Text: ink-3 is the smallest readable grey on paper (5:1); ink-4 is decoration only. */
    '--dsw-alias-label-primary': t((p) => p.ink),
    '--dsw-alias-label-primary-bluish': t((p) => p.ink),
    '--dsw-alias-label-primary-dimmed': t((p) => p.ink2),
    '--dsw-alias-label-primary-foreground': t((p) => p.paper2),
    '--dsw-alias-label-primary-inverted': t((p) => p.paper2),
    '--dsw-alias-label-secondary': t((p) => p.ink2),
    '--dsw-alias-label-tertiary': t((p) => p.ink3),
    '--dsw-alias-label-quaternary': t((p) => p.ink4),
    '--dsw-alias-label-caption': t((p) => p.ink3),
    '--dsw-alias-label-dimmed': t((p) => p.ink4),
    '--dsw-alias-label-error': t((p) => p.orangeInk),
    '--dsw-alias-label-shimmer': t((p) => p.a(0.32)),
    '--dsw-alias-label-document-preview': t((p) => p.ink2),
    '--dsw-alias-label-deep-diving': t((p) => p.ink2),
    '--dsw-alias-label-deep-diving-shimmer': t((p) => p.ink4),
    '--dsw-alias-link': t((p) => p.ink),
    '--dsw-alias-menu-icon': t((p) => p.ink2),

    '--dsw-alias-markdown-citation': t((p) => p.paper0),
    '--dsw-alias-markdown-code-block': t((p) => p.sheet),
    '--dsw-alias-markdown-code-block-banner': t((p) => p.paper2),
    '--dsw-alias-markdown-code-segment-selected': t((p) => p.sheet),
    '--dsw-alias-markdown-code-segment-unselected': t((p) => p.paper2),
    '--dsw-alias-markdown-inline-code': t((p) => p.paper0),
    '--dsw-alias-markdown-placeholder': t((p) => p.ink4),
    '--dsw-alias-markdown-tag': t((p) => p.paper0),

    /* Chrome. The sidebar's glass is drawn by the stylesheet; this fill colours the Windows caption strip
       and, through the desktop preload (which reads it), the native caption buttons. Sheet = the glass's
       tone at its top edge, so strip and sidebar read as one frame (css/02-sidebar.css keeps the frame
       under the glass paper). */
    '--dsw-specific-sidebar-fill': t((p) => p.sheet),
    '--dsw-specific-sidebar-nav-item-active': t((p) => p.a(0.08)),
    '--dsw-specific-sidebar-nav-item-active-accent': t((p) => p.ink),
    '--dsw-specific-bubble': t((p) => p.sheet),
    '--dsw-specific-bubble-highlight': t((p) => p.paper0),
    '--dsw-specific-input-major': t((p) => p.sheet),
    '--dsw-specific-login-input': t((p) => p.sheet),
    '--dsw-specific-selector': both('transparent'),
    '--dsw-specific-tip': t((p) => p.sheet),
    '--dsw-specific-menu': { light: 'rgba(250,250,248,.82)', dark: 'rgba(24,24,23,.86)' },
    '--dsw-menu-surface-fill': { light: 'rgba(255,255,255,.6)', dark: 'rgba(28,28,27,.72)' },
    '--dsw-menu-backdrop-filter': { light: 'blur(14px) saturate(.8) brightness(1.03)', dark: 'blur(14px) saturate(.8)' },
    '--dsw-mask-blur': both('blur(1.5px)'),
    '--dsw-alias-menu-group-header-fill': { light: 'rgba(246,245,242,.94)', dark: 'rgba(19,19,18,.94)' },
    '--dsw-alias-settings-card-fill': t((p) => p.sheet),
    '--dsw-alias-settings-card-stroke': t((p) => p.a(0.16)),
    '--dsw-alias-scrollbar-bg-l1': t((p) => p.a(0.16)),
    '--dsw-alias-scrollbar-bg-l2': t((p) => p.a(0.2)),
    '--dsw-alias-scrollbar-hover-l1': t((p) => p.a(0.4)),
    '--dsw-alias-scrollbar-hover-l2': t((p) => p.a(0.44)),
    '--dsw-alias-tooltip-bg': t((p) => p.ink),
    '--dsw-alias-tooltip-key-bg': t((p) => p.ink2),
    '--dsw-alias-toast-bg': t((p) => p.ink),
    '--dsw-alias-toast-label': t((p) => p.paper2),
    '--dsw-alias-switch-thumb': t((p) => p.ink),
    '--dsw-alias-turn-trigger-bg': t((p) => p.a(0.04)),
    '--dsw-alias-turn-trigger-bg-hover': t((p) => p.a(0.08)),
    '--dsw-alias-separator-primary': t((p) => p.a(0.22)),

    /* States: orange = attention / warning / error (as text: orange-ink); lime = live; ink = done. */
    '--dsw-alias-state-business-primary': t((p) => p.ink),
    '--dsw-alias-state-business-tertiary': t((p) => p.a(0.07)),
    '--dsw-alias-state-error-primary': t((p) => p.orangeInk),
    '--dsw-alias-state-error-secondary': t((p) => p.orange),
    '--dsw-alias-state-success-primary': t((p) => p.limeInk),
    '--dsw-alias-state-success-secondary': t((p) => p.lime),
    '--dsw-alias-state-success-tertiary': t((p, m) => (m === 'light' ? 'rgba(166,219,36,.2)' : 'rgba(180,232,58,.16)')),
    '--dsw-alias-state-idle-primary': t((p) => p.ink4),
    '--dsw-alias-state-warn-primary': t((p) => p.orange),
    '--dsw-alias-state-warn-secondary': t((p) => p.orange),
    '--dsw-alias-state-warn-tertiary': t((p) => p.hatch),
    '--dsw-alias-state-warn-label': t((p) => p.orangeInk),

    /* Type */
    '--dsw-font-family': both(FONT_BODY),
    '--dsw-font-family-brand': both(FONT_BRAND),
    '--ds-font-family-code': both(FONT_CODE),

    /* Geometry: square corners, no soft shadows; elevation is a hairline. */
    '--dsw-radius-xs': both('0px'),
    '--dsw-radius-sm': both('0px'),
    '--dsw-radius-md': both('0px'),
    '--dsw-radius-lg': both('0px'),
    '--dsw-radius-xl': both('0px'),
    '--dsw-radius-panel': both('0px'),
    '--dsw-focus-ring-color': t((p) => p.ink),
    '--dsw-focus-ring-width': both('1px'),
    '--dsw-shadow-lv1': both('none'),
    '--dsw-shadow-lv1-blur': both('none'),
    '--dsw-shadow-lv2': both('none'),
    '--dsw-shadow-lv3': both('none'),
    '--dsw-elevation-stroke-color': t((p) => p.a(0.3)),
    '--dsw-elevation-stroke': both('0 0 0 1px var(--dsw-elevation-stroke-color)'),
    '--dsw-elevation-panel': both('0 0 0 1px var(--dsw-elevation-stroke-color)'),
    '--dsw-elevation-prominent': both('0 0 0 1px var(--dsw-elevation-stroke-color)'),
    '--dsw-elevation-soft': both('0 0 0 1px var(--dsw-elevation-stroke-color)'),
  }
})()

defineSkin({ tokens: TOKENS })
