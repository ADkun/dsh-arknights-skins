# Repository rules

RHINE OS is a DSH theme bundle. DSH scopes CSS Modules with a build hash that changes every release. Skin sources name semantic targets; the runtime resolves them against the running DSH.

## Commands

- `npm test` — semantic-target module, resolver, offline check, build guard and release checks.
- `npm run build` — regenerate `client.js` from `core/` and `skins/`.
- `npm run check -- <DSH packages dir>` — audit semantic targets against an installed DSH build (read-only).

## Rules

| Rule | Enforced by |
|---|---|
| Never put a DSH build hash in skin source. Write `rl:<package>/<sheet>.<part>` inside `[class~="…"]`; e.g. `rl:ui-primitives/Modal.root`. | `scripts/build.mjs` rejects hard-coded or malformed class tokens; `scripts/build.test.mjs` proves the rejection; `scripts/resolve.test.mjs` scans selectors and CSS. |
| Qualify every target with its DSH package short name and stylesheet file name. | `core/semantic.mjs` is the single implementation of target grammar, module keys and four-state classification used by runtime, build, offline check and tests. |
| Keep DSH element names in `core/selectors.mjs`; CSS refers to them as `@@name`, scripts as `sel('name')`. | `scripts/build.mjs` fails on unknown selector names. |
| When DSH removes or renames a part, change the semantic target or its styling. Never reintroduce a per-version hash map. | `npm run check` lists pending, stale or ambiguous targets; the runtime self-check reports them in the UI. |

> 工作记录（认知 / 发现 / 开放问题）在 `.agents/AGENTS.md`，一行一主题。
