---
kind: knowledge
status: confirmed
topic: dsh-plugin-compatibility
sources:
  - DSH 0.4.0-alpha.3 installed packages under C:/Users/adkun/AppData/Roaming/npm/node_modules/@deepseek-ai/dsh/node_modules/@deepseek-ai (lib/client.js)
  - dsh-arknights-skins 0.3.6 core/fingerprints.json, scripts/rehash.mjs, live __rhineStyles() on http://127.0.0.1:3080/
updated: 2026-12-27
---
**结论**：DSH 0.4.0-alpha.3 regenerated every one of the 79 CSS module hashes used by dsh-arknights-skins; the exact class-to-source map can be extracted deterministically from each installed package's `lib/client.js` CSS registry (`"<path>":{text:context=>\`...\`}`), without a browser capture.

- 15 unused fingerprint parts were removed in alpha.3 (e.g. `GAkraW_searchStatus`, `V7pFBG_pageIntro`, `m2i3Fa_failure`); `scripts/rehash.mjs --write` guards against silent fingerprint loss, so unused removed parts must be pruned from `core/fingerprints.json` before writing.
- Verified against the live DSH web profile: `__rhineSelfCheck(true)` returns `miss: []`, `renamed: []`, `stale: []`; only `dq5LxG` (DiscoverSection) is `pending` when the built-in plugin market module is not mounted.