/* Rhine Lab identity: the system name (decided 2026-11-06). The lockup (features/sidebar.js), the home welcome
   (features/home.js) and the boot screen (boot/boot.js, which keeps its own copy) read from here. */
const NAME = { brand: 'RHINE LAB', line2: ['SYNTHESIZE', 'INFORMATION'], os: 'AGENT', welcome: 'AGENT OS' }

/* The faction mark: Rhine Lab's ∞, one path in a 60 70 970 455 box. The background loop (features/conversation.js),
   the 3D home mark (features/home.js), the settings tiles (features/settings.js) and the core settings page read it
   from here; the boot screen (boot/boot.js) keeps its own copy. Hypergryph's mark: not covered by the MIT
   license (NOTICE.md). */
const INF_PATH = 'M527.5 297L656.3 176A166 166 0 1 1 656.3 418L398.7 176A166 166 0 1 0 398.7 418Z'
defineSkin({ mark: { viewBox: '60 70 970 455', d: INF_PATH } })
