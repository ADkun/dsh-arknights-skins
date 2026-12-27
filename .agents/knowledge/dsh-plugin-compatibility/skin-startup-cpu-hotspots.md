---
kind: knowledge
status: confirmed
topic: dsh-plugin-compatibility
sources:
  - _tmp/perf/artifacts/final-base-start-{1..5} and final-opt-start-{1..5} (.summary.json and .cpuprofile, strictly interleaved A/B/A/B 20 s windows, 250 us sampling, verified single-copy clean)
  - _tmp/perf/artifacts/final3-base-steady-{1..5} and final3-opt-steady-{1..5} (.steady.json and .steady.cpuprofile, 5 alternating intercepted 10 s idle windows after 12 s warm; stats script _tmp/perf/final3-stats.mjs)
  - _tmp/perf/verify-final.mjs (assertion-based live check, exit 0), skins/rhine-lab/features/home.js, skins/rhine-lab/features/sidebar.js, core/resolve.js, core/semantic.mjs, scripts/css-rewrite.mjs, core/apply.js, core/selfcheck.js, core/settings-page.js
updated: 2026-12-27
---
**结论**：On DSH 0.4.0-alpha.3 with this machine plugin set, RHINE OS startup CPU was dominated by repeated layout measurement, stylesheet selector work and observer/timer churn rather than stylesheet size; in a strictly interleaved 5-pair un-intercepted batch, plugin-on-stack CPU fell from median 1988.6 ms (range 1826.7-2098.5) to 236.2 ms (191.2-278.4), -88.1 percent or 8.42x lower (exact rank-sum p=0.0079), while scriptMs fell 42.4 percent and pluginReadyMs fell 19.8 percent, and plugin CPU in 5 paired steady-idle 10 s windows fell from 6.6-10.6 ms to 0.0 ms in every window.

- Biggest single win: markFields in home.js sampled a 2400-point SVG getPointAtLength lookup table at startup (markFields inclusive 844.9 ms in clean-active-2 and 1164.5 ms in exp1-active baseline profiles, near 0 after). An analytical integral of three straight segments and two R=166 arcs gives max sample error 0.201 px.
- Selector compilation: build-time :is() subject expansion (scripts/css-rewrite.mjs using .__rl_target_N markers; test in scripts/resolve.test.mjs pins that semantic [class~=rl:] targets expand through markers) plus prefiltering liveSheets to used module keys, per-stylesheet parse WeakMap caches, and one-pass fillTargets with CSS.escape. Installed CSS stayed byte-identical to HEAD for all four shared sheets.
- Observers and timers: sidebar class observer was woken ~1347 times/s by unrelated animations. Narrowing attributeFilter to aria-selected/aria-expanded, removing 2 s / 1 s / 1.5 s heartbeats in conversation/pages/motion, and arming the sent-bubble observer only 5.1 s around sends removed steady churn.
- Self-check: start() runs no interval; settings mount runs one immediate full pass (~15-34 ms warm, only when settings opens) and watch() runs idle slices to completion on reset() while settings stays open.
- Duplicate font sheet: rhine-os/fonts duplicated the 128841-byte font CSS inside rhine-os/page; dropping it cut skin <style> bytes from 485224 to 356383 (-26.6 percent).
- Remaining startup plugin cost (~236 ms) includes placeRail (~70-100 ms of native layout read samples under its JS frame), installStyle DOM insertion (~23-33 ms), stylesheet walk/prefilter (~8-16 ms) and small mount callbacks. Whole-page load speed is bounded by DSH >11 MB combined plugin bundle and unrelated DSH RAF/theme-color loops, so 100x end-to-end page load from skin work alone is physically unreachable.
- Honest non-win: a placeRail read-before-write and write-skip micro-edit showed no measurable win beyond overlapping noise and was reverted; keep simplifications backed by interleaved measurements.
