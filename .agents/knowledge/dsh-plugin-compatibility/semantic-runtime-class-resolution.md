---
kind: decision
status: confirmed
topic: dsh-plugin-compatibility
sources:
  - dsh-arknights-skins 0.4.0 core/resolve.js, core/selectors.mjs, scripts/semantic.mjs, package.json engines.dsh
  - semver check against package.json engines.dsh (19 accepted/rejected boundary versions)
  - scripts/check.mjs output against DSH 0.4.0-alpha.3 installed packages: 463/463 targets resolved
  - scripts/resolve.test.mjs and scripts/build.test.mjs (12 tests passing)
  - live DSH web page http://127.0.0.1:3080/: __rhineSelfCheck(true) miss=[], stale=[], ambiguous=[]; 459 resolved, 4 pending ui-plugin-market/DiscoverSection
updated: 2026-12-27
---
**结论**：Skin sources name semantic DSH targets `rl:<package>/<Sheet>.<part>` and `core/resolve.js` resolves them from the live page's stylesheets on every sheet change; per-version fingerprints, `scripts/rehash.mjs` and `scripts/modules.mjs` are deleted.

- Why: DSH rehashes every CSS Module class each release. Rewriting 570 tokens across 14 files produced ~1800-line mechanical diffs per version and pinned the source to one build.
- How: `readModules()` keys loaded DSH stylesheets by package short name + file name (`ui-primitives/Modal`) and indexes `hash_part` tokens by part; unresolved targets stay placeholders, missing parts are stale, duplicate owners are ambiguous.
- Enforcement: `scripts/build.mjs` rejects hard-coded hashes; `scripts/semantic.mjs` is the shared validator; `scripts/check.mjs` audits an installed DSH; `AGENTS.md` keeps the rule table.
- Verified across two builds with one skin source: alpha.3 registry 463/463 and the alpha.1 fingerprint map from 0.3.5 resolved all 463 targets. Structural renames/removals still require a semantic target or styling change and are reported, so compatibility is automatic for hash churn, not for every possible DOM redesign.
- Contract: `engines.dsh` is `^0.3.0-rc.2 || ^0.4.0-alpha.1`; the range accepts 0.4.0-alpha.1 onward, including beta/rc and stable 0.4.x, while rejecting 0.4.1 prereleases and 0.5.0. README wording separates that supported range from the alpha.3 build actually tested live.