# Embedded fonts

`scripts/build.mjs` inlines all three files into `client.js` as base64 `@font-face` rules (the DSH module
loader only loads `client.js`, so assets have to travel inside it). `index.js` also sends the Montserrat
subset to the boot screen.

| Family in CSS   | File                          | Use                                   | License |
|-----------------|-------------------------------|---------------------------------------|---------|
| `RL Inter`      | `Inter-400-latin.woff2`       | Latin UI and body text, weight 400    | SIL OFL 1.1, `OFL.txt` |
| `RL Inter`      | `Inter-600-latin.woff2`       | Latin UI and body text, weights 500–900 | SIL OFL 1.1, `OFL.txt` |
| `RL Montserrat` | `Montserrat-RL-subset.woff2`  | Wordmark, labels, headings (wght 300–900) | SIL OFL 1.1, `Montserrat-OFL.txt` |

- Inter: Rasmus Andersson, latin subset of the Google Fonts variable build.
- Montserrat: Julieta Ulanovsky et al., Google Fonts variable build subset to Basic Latin
  plus `· — – × ° № ∞`. Montserrat is the closest open match to the geometric grotesque in
  the Rhine Lab film ("RHINE LAB / SYNTHESIZE INFORMATION / ANALYSIS OS").
- Chinese text falls back to the system's Noto Sans SC / Source Han Sans SC, then Microsoft YaHei.
