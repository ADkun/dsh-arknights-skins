---
kind: knowledge
status: confirmed
topic: dsh-plugin-compatibility
sources:
  - _tmp/perf/artifacts/final2-opt-start-2.cpuprofile (scriptId 6 bundle held baseline line offsets markFields@79583/placeBox@81037 while scriptId 49 /plugins/??dsh-arknights-skins/client.js&rev=b0e803e8536c held optimized placeBox@2854; both executed in one page)
  - _tmp/perf/artifacts/final2-opt-start-2.summary.json (styleMs 4430+ ms spike vs ~600-800 ms clean, plugin CPU ~2115 ms vs ~220-232 ms clean)
  - index.js (boot rows read from skins/rhine-lab/boot/ on every webserver/index-inject emit)
  - Reproduced on DSH 0.4.0-alpha.3 web server http://127.0.0.1:3080/ on 2026-12-27
updated: 2026-12-27
---
**结论**：Benchmarking a DSH plugin by overwriting its `client.js` on disk between page loads is unsafe while the server runs: bundle URL `rev` changes on write, and a navigation can receive a cached combined `/plugins/??...` bundle with the previous bytes and then load a second, hot-reloaded copy of the module via `/plugins/??<plugin>/client.js&rev=...`, executing both versions at once.

- Symptom: CPU profiles contain our function names at both baseline line offsets (inside the `dsh-client-ui-cordis...` combined bundle script) and optimized line offsets (in a separate script whose URL is `/plugins/??dsh-arknights-skins/client.js&rev=...`). Resulting `styleMs`/`taskMs` spikes (~4.4 s / ~11.3 s) are contention between two skin instances, not a regression of the candidate.
- Deterministic alternative that needs zero disk writes: keep disk at the optimized build so `rev` never changes, enable CDP `Fetch.enable` with `responseCode: 200` (not `status`) and replace the exact module byte slice inside the live combined bundle body plus the exact inline boot `(function(CONF){...})(...)` string in authenticated `index.html`.
- Per-run assertions that caught contamination: count `Debugger.scriptParsed` URLs containing `/plugins/??<plugin>/` (expect 0), count active skin `<style>` tags (baseline 5 vs optimized 4), assert `fstats.errors` empty, and match a known function's profile line against `LO + sourceLine - 1` (`LO` = 78145 0-based for our module at bundle 1-based line 78146 in that build).
- Trade-off: Fetch interception of an ~11.3 MB script changes timing and slightly alters the settled page state (about 2450 DOM nodes and self-check ok=67 vs about 3120 nodes and ok=96 un-intercepted). Confirm headline plugin-attributable CPU on un-intercepted loads of the working tree too.
- Boot rows (`boot.css`, `boot.js`) are re-read from disk on every served `index.html` (`index.js`), whereas `client.js` is served through the module-loader bundle.
