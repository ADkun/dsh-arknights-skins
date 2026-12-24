<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/wordmark-dark.svg">
    <img src="brand/wordmark-light.svg" alt="ARKNIGHTS · Faction skins" width="420">
  </picture>
</p>

<p align="center">
  Arknights faction skins for the DeepSeek Harness (DSH) desktop app and web UI.<br>
  Included so far: <b>Rhine Lab · RHINE OS</b>
</p>

<p align="center">
  <a href="README.md">中文</a> | English
</p>

> Unofficial, non-commercial Arknights fan work. No affiliation with Hypergryph or DeepSeek. Original code is MIT-licensed. Fonts use SIL OFL 1.1. Game names, marks and fan material are excluded from the MIT grant. See [NOTICE.md](NOTICE.md).

## Preview

**[Watch the RHINE OS demo](docs/media/rhine-os-720p60.mp4?raw=1)** · 57.5 s · 720p60 · Music on

The video shows an earlier build. The toolbar and settings have since changed.

**Home** · a 3D ∞ built from tiles, with a light that follows the pointer

<p>
  <img src="docs/screenshots/home-light.jpg" alt="Home (light)" width="49%">
  <img src="docs/screenshots/home-dark.jpg" alt="Home (dark)" width="49%">
</p>

**Conversation** · file-number header, numbered messages, restyled tables and code blocks

<p>
  <img src="docs/screenshots/conversation-light.jpg" alt="Conversation (light)" width="49%">
  <img src="docs/screenshots/conversation-dark.jpg" alt="Conversation (dark)" width="49%">
</p>

**Plugins**

<p>
  <img src="docs/screenshots/plugins-light.jpg" alt="Plugins (light)" width="49%">
  <img src="docs/screenshots/plugins-dark.jpg" alt="Plugins (dark)" width="49%">
</p>

**Settings → Skin**

<p>
  <img src="docs/screenshots/settings-light.jpg" alt="Settings · Skin (light)" width="49%">
  <img src="docs/screenshots/settings-dark.jpg" alt="Settings · Skin (dark)" width="49%">
</p>

Light on the left, dark on the right. The examples use demo data. Home and settings show version 0.3.2. The conversation and plugins screenshots show an earlier build.

## Rhine Lab · RHINE OS

The whole interface is redrawn in the visual language of the Rhine Lab film: warm grey paper, ink blocks and a drafting grid, with lime marking whatever is current.

- **Boot screen:** replaces DSH's loading page with an "access authorisation" sequence; Esc skips it. If plugins fail to load, a WARNING page lists the failed entries.
- **Home:** a 3D ∞ built from square plates, lit by a light that follows the pointer and a fixed light above it. When you send the first message, it shrinks and settles into the conversation's background ∞.
- **Conversation:** a fixed background ∞ with a gap flowing around the loop, faster while a reply is generating. The header carries a file number, user messages are numbered, and code blocks, tool calls and approval cards are restyled to match.
- **Sidebar:** frosted glass. Workspaces are glass cards that lift one after another under the pointer. The current session is an ink band with a lime cursor.
- **Transitions:** session titles fly into the header, and pages switch with an ink wipe. The settings dialog, sidebar and right panel animate as they open and close.
- **Light and dark:** follows DSH's theme setting.

## Install

This skin applies to the entire DSH interface. Enable one global theme at a time to avoid conflicting colors and layouts. By default, the intro replaces the DSH loading screen and may overlap with other startup animations. Press Esc to skip it or turn it off in Settings → Theme Skins → Boot sequence.

Targets DSH 0.3 starting at 0.3.0-rc.2, plus 0.4.0-alpha.1. Web testing on Windows covers 0.3.0-rc.2 through rc.5 and 0.4.0-alpha.1. Other 0.4 previews need separate validation. Desktop-specific features require separate verification. Use only the command for your profile. For desktop, launch the app once to initialize it and quit it completely before installing.

Back up any existing installation and use the same source when updating.

### Install or update from npm

```sh
dsh plugin --profile desktop add dsh-arknights-skins@0.3.5
dsh plugin --profile web add dsh-arknights-skins@0.3.5
```

### Install from a local archive

Download [`dsh-arknights-skins-0.3.5.tgz`](https://github.com/Nuo-cl/dsh-arknights-skins/releases/download/v0.3.5/dsh-arknights-skins-0.3.5.tgz). To build the archive from source, run `npm pack` in the repository root with Node.js 20 or later. Run the matching command from the download directory.

```sh
dsh plugin --profile desktop add ./dsh-arknights-skins-0.3.5.tgz
dsh plugin --profile web add ./dsh-arknights-skins-0.3.5.tgz
```

### After installation

Restart the target application and check the plugin is enabled. Keep the archive if you installed from a local file.

### Permissions and data

The host reads bundled fonts, scripts and styles to inject the boot animation. The client uses page elements, including session titles and workspace names, for layout and transitions. Preferences stay in local storage. The plugin needs no API key, sends no conversation data to external services and runs no shell commands.

## Settings

Under **Settings → Theme Skins** in DSH:

| Option | What it does |
|---|---|
| Enable skin | Off restores the stock DSH look at once, without a restart |
| Background ∞ lap | 16 / 12 / 8 seconds per lap while idle; 4 seconds while a reply is generating |
| Boot sequence | Turns the boot screen on or off; it can also be previewed at any time |
| Decoration | The sidebar wordmark, the home emblem and the corner signature |
| Reduce motion | Follows the system setting by default. On: still background and direct transitions |
| Selector self-check | Lists interface elements the skin can't find in this DSH version; see below |

The intro uses the fixed name `OPERATOR`. Skin and motion preferences are kept in local storage. DSH controls the theme preference. The authorization sequence is decorative.

## After a DSH update

The skin finds each part of the interface through DSH's internal class names, which can change when DSH updates.

- **Automatic remapping:** the resolver checks the owning package, stylesheet path and parts. Tied matches remain unresolved.
- **Self-check:** **Settings → Theme Skins → Selector self-check** lists the elements it still can't find. If anything is missing, those parts may look off.
- **Reporting:** when that happens, please open an [issue](https://github.com/Nuo-cl/dsh-arknights-skins/issues) with your DSH version and a screenshot of the self-check.

### Source maintenance

Run `npm test` and `npm run build`. To refresh hashes, open the relevant views in DSH, run `copy(__rhineStyles())` in DevTools, and save the result as `styles.json`. Preview with `node scripts/rehash.mjs styles.json`. Back up the sources before adding `--write`, then repeat the preview, tests and build. Plain class lists are diagnostic only. Review missing modules or removed parts before writing. Use `__rhineSelfCheck(true)` to reset cached hits and inspect the current view.

## Motion and performance

The home emblem and background use OffscreenCanvas and a worker where available, with a main-thread fallback. Use **Settings → Theme Skins** to reduce motion or disable the intro.

## License

- **Code:** [MIT](LICENSE).
- **Arknights material:** names, marks and lore belong to Hypergryph and are not covered by the MIT License.
- **Fonts:** Inter and Montserrat are licensed under the SIL OFL 1.1.

See [NOTICE.md](NOTICE.md) for the full notice.

## Marketplace listing

This project authorizes [DSH Plugin](https://dsh-plugin.org/) to list this repository and display plugin information on its site.
