# Test results

Ran all four helpers from `C:\Temp\Game` with Node 24.18.0 and Sharp 0.34.5 (libwebp 1.6.0). Tests read the shipped art and the existing v39 scratch files. All test outputs went to fresh temporary paths. Nine original input SHA-256 hashes matched before and after the run. No image generation was invoked.

| Helper | Fixture | Output |
| --- | --- | --- |
| `local-edit.cjs crop` | `assets/heroes/bren-great-idle.webp`, box `346 166 128 136` | 128×136 → 512×544. An attempted second write returned `EEXIST`; the first crop's hash was unchanged. |
| `local-edit.cjs mask` | Two traced polygons around the existing idle gloves, with one protection polygon | 812×512, 2,125 nonzero pixels, 283 feathered pixels. Sampled protected and exterior pixels were zero. |
| `local-edit.cjs composite` and `verify` | Fitted existing v39 `gen-idle1.png` and `mask-idle1-a.png` over the shipped Bren idle | 812×512, 2,348 mask pixels, 2,314 changed inside and **0** outside. Reopening the PNG reproduced both counts. The new traced mask also composited with **0** outside and 2,112 inside. Passing a mismatched armor image to `verify` failed as expected. |
| `export-webp.cjs` | Composite PNG | 812×512, 38,690 bytes, **0** changed alpha pixels, 70,041 changed RGB pixels at quality 92. An attempted second write returned `EEXIST`. |
| `measure.cjs sprite` | `ogrunt-idle.webp` and `tidalkraken-idle.webp` | 440×512, expected feet (220, 499.00032), alpha bounds [43, 85, 412, 502). Boss 640×640, expected feet (320, 624), alpha bounds [51, 122, 598, 627). Bounds include effects and faint alpha. |
| `measure.cjs sequence` | Approximate W → U → M landmarks from Bren's existing swing frames | Blade angles 128.980°, 90.503°, 32.957°. U reciprocal 1.133. W→U travel for dominant, supporting, tip was 122.038, 99.355, 228.107 px. U→M was 62.285, 42.675, 234.581 px. All three tracks flagged both steps against the short window's quarter-travel checks. |
| `review.cjs` | Dark/light Bren crops, fitted plate layer, Dunes with and without guides, Drywash ground strip, Orc Grunt idle/attack | Wrote 5 rows with 12 cells. HTML had the four 4× crops, all six map markers including (92%, 34%), the 60% ground guide, and the layer overlay. |

## Codex discovery

Installed npm CLI reported `codex-cli 0.172.0`. Ran `codex.cmd debug prompt-input "Check the available Wildlight art workflow."` from a fresh temporary directory containing the skill under `.agents/skills/wildlight-art-codex/`. The model-visible skill list included `wildlight-art-codex`, its description, and `wildlight-art-codex/SKILL.md`. The permanent project and user skill search directories were outside the session's writable scope.

## What is still imperfect

The sequence fixture covers three poses with approximate landmarks and exercises the calculations. A full swing acceptance review requires all frames and measured landmarks. The quality-92 export passed alpha preservation. Pixel identity was verified on PNG, and exact lossless WebP encoding remains untested by these helpers. The review helper's generated markup was checked, and the existing source art was visually inspected. This task ran no new image edits or live game sessions.
