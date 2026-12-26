# knowledge / dsh-plugin-compatibility

2 条 · 2026-12-27 · 由 `sediment.mjs index` 生成，别手改。

| 状态 | 结论 | 文件 |
|---|---|---|
| confirmed | DSH 0.4.0-alpha.3 regenerated every one of the 79 CSS module hashes used by dsh-arknights-skins; the exact class-to-source map can be extracted deterministically from each installed package's `lib/client.js` CSS registry (`"<path>":{text:context=>\`...\`}`), without a browser capture. | `dsh-0-4-0-alpha-3-css-module-hashes.md` |
| confirmed | Skin sources name semantic DSH targets `rl:<package>/<Sheet>.<part>`; `core/semantic.mjs` is the single implementation of target grammar, module keys and four-state classification shared by runtime, build, offline check and tests, `core/resolve.js` owns the read-only selector views and live-change subscription, and `core/selfcheck.js` recognizes context probes explicitly while projecting target-blocked outcomes onto the legacy summary; per-version fingerprints and `scripts/rehash.mjs`/`scripts/modules.mjs` are deleted. | `semantic-runtime-class-resolution.md` |
