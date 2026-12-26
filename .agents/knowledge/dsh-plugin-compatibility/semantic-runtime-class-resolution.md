---
kind: decision
status: confirmed
topic: dsh-plugin-compatibility
sources:
  - dsh-arknights-skins 0.4.0 core/semantic.mjs, core/resolve.js, core/apply.js, core/selfcheck.js, scripts/installed-bundle.mjs, scripts/check.mjs, scripts/build.mjs, package.json engines.dsh
  - semver check against package.json engines.dsh (19 accepted/rejected boundary versions)
  - scripts/check.mjs output against DSH 0.4.0-alpha.3 installed packages: 298 stylesheets, 463/463 targets resolved, 0 pending
  - scripts/semantic.test.mjs, scripts/check.test.mjs, scripts/resolve.test.mjs, scripts/build.test.mjs and npm test (28 passing)
  - live DSH web page http://127.0.0.1:3080/: __rhineSelfCheck(true) miss=[], stale=[], ambiguous=[]; 459 resolved, 4 pending ui-plugin-market/DiscoverSection. A temporary duplicate Button.module.css moved Button.button to ambiguous, replaced rhine-os/style, and restored all 459 tokens plus the original tag after removal.
updated: 2026-12-27
---
**结论**：Skin sources name semantic DSH targets `rl:<package>/<Sheet>.<part>`; `core/semantic.mjs` is the single implementation of target grammar, module keys and four-state classification shared by runtime, build, offline check and tests, and `core/resolve.js` reports each live change as one run record plus a state subscription so stylesheet swaps and self-check resets each have one owner; per-version fingerprints and `scripts/rehash.mjs`/`scripts/modules.mjs` are deleted.

- Why: DSH rehashes every CSS Module class each release. Rewriting 570 tokens across 14 files produced ~1800-line mechanical diffs per version and pinned the source to one build.
- How: `resolveTargets()` keys adapter sheets by package short name + file name (`ui-primitives/Modal`) and indexes CSS-decoded `hash_part` tokens by part. Missing modules are pending, missing parts stale, duplicate owners ambiguous; unresolved targets stay placeholders.
- Adapters: the runtime CSSOM adapter collects live selector text. The installed-bundle adapter reads registry CSS and cooks its JS template escapes before handing actual CSS text to the shared module. `check.mjs` scans every skin's CSS and reports pending/stale/ambiguous with exit codes 0/1/2.
- Change protocol: `run()` returns `{ css, stateChanged }`; `css` is the newly compiled CSS or `null`, while `stateChanged` also covers report-only pending/stale/ambiguous changes. `apply` swaps sheets only when `css` is non-null; `selfCheck` subscribes to resolver changes inside its own start/stop lifecycle. The old `revision`/`css` accessors and apply's cross-call `selfCheck.reset()` are gone.
- Enforcement: `scripts/build.mjs` rejects hard-coded hashes, including CSS-escaped forms through shared `isHashedClass()`; `AGENTS.md` keeps the rule table. `core/semantic.mjs` remains the only implementation, embedded into `client.js` by stripping its ESM export keywords during build.
- Verified across two builds with one skin source: alpha.3 registry 463/463 and the alpha.1 fingerprint map from 0.3.5 resolved all 463 targets. Structural renames/removals still require a semantic target or styling change and are reported, so compatibility is automatic for hash churn, not for every possible DOM redesign.
- Contract: `engines.dsh` is `^0.3.0-rc.2 || ^0.4.0-alpha.1`; the range accepts 0.4.0-alpha.1 onward, including beta/rc and stable 0.4.x, while rejecting 0.4.1 prereleases and 0.5.0. README wording separates that supported range from the alpha.3 build actually tested live.