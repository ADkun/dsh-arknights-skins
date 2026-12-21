# 版权与授权说明 · Notice

[中文](#中文) | [English](#english)

## 中文

本项目是基于《明日方舟》的**非官方同人作品**，与鹰角网络（Hypergryph）、DeepSeek 没有任何关联，同人内容仅供非商业使用。原创代码的 MIT 许可见下文。

### 1. 代码：MIT

除第 2、3 节列出的内容外，本仓库的源代码以 [MIT 许可证](LICENSE) 发布，包括样式、脚本、构建工具，以及皮肤的配色、版式和动效实现。

### 2. 明日方舟相关内容：不在 MIT 许可范围内

《明日方舟》（Arknights）及其中各阵营的名称、标志、设定和文字，权利归鹰角网络所有。本项目以非商业同人作品的形式使用下列内容。我们无权对它们授权，所以它们**不适用 MIT 许可证**：

- **阵营标志：** 各皮肤 `identity.js` 里定义的标志图形，以及开机画面（`skins/*/boot/`）里的同一图形。例如莱茵生命的 ∞ 标志，它按形象片画面重绘，不是官方素材文件。
- **阵营名称和设定文字：** 例如「莱茵生命」「RHINE LAB」「SYNTHESIZE INFORMATION」，以及皮肤里引用的形象片文字。
- **作品名称：** 「明日方舟」「Arknights」，以及 `brand/` 里用这个名称排成的 ARKNIGHTS 字标。字标用开源字体排成，不是官方标志。
- **预览截图和宣传片：** `docs/screenshots/` 里的界面截图和 `docs/media/` 里的宣传片和分享封面展示了上述标志和名称，同样不适用 MIT 许可证。截图里的会话和工作区是演示数据。

如果你分发包含这些内容的修改版，请同样保持非商业，并注明「基于《明日方舟》的二次创作，禁止商用」。权利人如有异议，请提 issue 联系，我们会尽快修改或移除相关内容。

分发修改版时，请标明修改内容和维护者，保留适用于代码和字体的许可及版权声明。分发者负责核实所含素材的使用权限，并对自己的改动和分发行为负责。下游版本请提供自己的反馈渠道，避免让用户误认其由原项目维护。

本仓库不包含任何游戏原始素材（立绘、游戏截图、音频、视频或官方图标文件）。

### 3. 字体：SIL Open Font License 1.1

| 文件 | 字体 | 授权文本 |
|---|---|---|
| `fonts/Inter-400-latin.woff2`、`fonts/Inter-600-latin.woff2` | Inter，© The Inter Project Authors | [`fonts/OFL.txt`](fonts/OFL.txt) |
| `fonts/Montserrat-RL-subset.woff2` | Montserrat 子集，© The Montserrat Project Authors | [`fonts/Montserrat-OFL.txt`](fonts/Montserrat-OFL.txt) |

构建时字体以 base64 内嵌进 `client.js`。ARKNIGHTS 字标里的字形来自 Montserrat 和 Noto Sans SC（同为 SIL OFL 1.1），已转成轮廓。

## English

This project is an **unofficial fan work** based on Arknights. It is not affiliated with Hypergryph or DeepSeek. The fan material is for non-commercial use. The MIT terms for original code are described below.

### 1. Code: MIT

Except for what sections 2 and 3 list, the source code in this repository is released under the [MIT License](LICENSE). This covers the stylesheets, scripts, build tools, and the skins' palettes, layout and motion.

### 2. Arknights material: not covered by the MIT License

The names, marks, lore and text of Arknights and its factions belong to Hypergryph. This project uses the following as a non-commercial fan work. We cannot license them, so they are **not covered by the MIT License**:

- **Faction marks:** the mark each skin defines in its `identity.js`, and the same mark in the boot screen (`skins/*/boot/`). Rhine Lab's ∞, for example, is redrawn from the film and is not an official asset file.
- **Faction names and lore text:** for example "莱茵生命", "RHINE LAB", "SYNTHESIZE INFORMATION", and the film text quoted in the skins.
- **The game's name:** "Arknights" / "明日方舟", and the ARKNIGHTS wordmark in `brand/`. The wordmark is set in open-source fonts and is not an official logo.
- **Preview screenshots and video:** the screenshots in `docs/screenshots/` and the video and social preview in `docs/media/` show the marks and names above, so they are not covered by the MIT License either. The sessions and workspaces in them are demo data.

If you distribute a modified version that contains this material, keep it non-commercial too and state that it is "derived from Arknights; commercial use prohibited". If you hold rights to this material and object to its use, please open an issue and we will change or remove it promptly.

When redistributing a modified version, please identify the maintainer and changes, retain the applicable code and font licenses and copyright notices, and provide your own support contact. Distributors are responsible for checking permissions for the materials they include and for their own changes and distribution. Please make it clear who maintains the modified version.

This repository contains no original game assets (character art, game screenshots, audio, video or official logo files).

### 3. Fonts: SIL Open Font License 1.1

| File | Font | License text |
|---|---|---|
| `fonts/Inter-400-latin.woff2`, `fonts/Inter-600-latin.woff2` | Inter, © The Inter Project Authors | [`fonts/OFL.txt`](fonts/OFL.txt) |
| `fonts/Montserrat-RL-subset.woff2` | Montserrat subset, © The Montserrat Project Authors | [`fonts/Montserrat-OFL.txt`](fonts/Montserrat-OFL.txt) |

The build inlines the fonts into `client.js` as base64. The ARKNIGHTS wordmark is outlined from Montserrat and Noto Sans SC glyphs (both SIL OFL 1.1).
