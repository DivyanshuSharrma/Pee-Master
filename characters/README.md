# PEE MASTER — Character Asset Pack

Production-ready 2D cartoon character sprite pack for **PEE MASTER**, designed to match the approved character-selection reference while upgrading anatomy, expressions, outlines, shading, and silhouettes.

## 1. Character Identities

| Character | Folder | Role | Visual Summary |
| --- | --- | --- | --- |
| **Sunny** | `sunny/` | Default bathroom champion | Brown styled hair, expressive large eyes, white T-shirt with smiley badge, green shorts, green-and-white sneakers. |
| **Chill Lou** | `chill-lou/` | Cool under pressure | Black hair under backwards green cap, dark sunglasses, open green tropical shirt over white tee, brown cargo shorts, green-and-white sneakers. |
| **Capt. Flush** | `capt-flush/` | Defender of porcelain | Blue superhero suit with original toilet emblem, red mask & flowing cape, yellow belt/gloves/boots. |
| **Disco Ray** | `disco-ray/` | Groovy golden aim | Big curly afro, gold star-shaped retro sunglasses, sparkling purple disco jacket, white flare trousers, purple-and-white platform shoes, gold medallion. |
| **Prof. Fizz** | `prof-fizz/` | Calculated trajectories | Wild white hair, brass goggles, round glasses, large white moustache, white lab coat, green shirt & bow tie, brown trousers, bubbling green potion flask. |

## 2. Generated Assets & Verification

All generated PNGs use genuine 32-bit RGBA alpha transparency (`Format32bppArgb`), verified at corner pixel `(0, 0) = RGBA(0,0,0,0)`.

| File | Dimensions | Pixel Format | Corner Alpha `(0,0)` | Size (bytes) |
| --- | --- | --- | --- | ---: |
| `sunny/sunny-idle.png` | `512 × 768` | `Format32bppArgb` | `0,0,0,0` | 254,622 |
| `sunny/sunny-happy.png` | `512 × 768` | `Format32bppArgb` | `0,0,0,0` | 281,611 |
| `sunny/sunny-surprised.png` | `512 × 768` | `Format32bppArgb` | `0,0,0,0` | 263,760 |
| `chill-lou/chill-lou-idle.png` | `512 × 768` | `Format32bppArgb` | `0,0,0,0` | 260,920 |
| `chill-lou/chill-lou-happy.png` | `512 × 768` | `Format32bppArgb` | `0,0,0,0` | 299,824 |
| `capt-flush/capt-flush-idle.png` | `512 × 768` | `Format32bppArgb` | `0,0,0,0` | 383,846 |
| `capt-flush/capt-flush-happy.png` | `512 × 768` | `Format32bppArgb` | `0,0,0,0` | 426,160 |
| `capt-flush/capt-flush-surprised.png` | `512 × 768` | `Format32bppArgb` | `0,0,0,0` | 352,178 |
| `disco-ray/disco-ray-idle.png` | `512 × 768` | `Format32bppArgb` | `0,0,0,0` | 346,856 |
| `disco-ray/disco-ray-happy.png` | `512 × 768` | `Format32bppArgb` | `0,0,0,0` | 367,199 |
| `disco-ray/disco-ray-surprised.png` | `512 × 768` | `Format32bppArgb` | `0,0,0,0` | 345,539 |
| `prof-fizz/prof-fizz-idle.png` | `512 × 768` | `Format32bppArgb` | `0,0,0,0` | 337,064 |
| `prof-fizz/prof-fizz-happy.png` | `512 × 768` | `Format32bppArgb` | `0,0,0,0` | 346,898 |
| `character-selection-atlas.png` | `2560 × 768` | `Format32bppArgb` | `0,0,0,0` | 1,678,320 |

> **Note:** `character-selection-atlas.png` is a visual reference strip containing the 5 `idle` poses side-by-side (`5 × 512px = 2560px` wide). Individual transparent PNGs are the runtime assets.

## 3. Recommended Phaser Display Dimensions & Scaling

Each `512 × 768` sprite places the character's feet near `y = 730 px` (`0.95 × 768`), with full-body height around `~690 px` (`0.90 × 768`):

- **Gameplay (`src/scenes/CharacterAndToilet.ts`)**:
  - Target character height on the bathroom floor (`charY = level.floorY = 600`): `~375 px`.
  - Recommended Phaser setup: `sprite.setOrigin(0.5, 0.95)` with `scale = 0.54` (renders `~276 × 415 px`, or `setDisplaySize(276, 415)`).
- **Characters Selection Screen (`src/ui/CharacterCard.ts`)**:
  - Preview box dimensions: `180 × 186 px`.
  - Recommended Phaser setup: `sprite.setOrigin(0.5, 0.5)` with `scale = 0.24` (renders `~123 × 184 px`).

## 4. Known Limitations

- **Missing Assets (2 of 15 expressions)**:
  - `chill-lou/chill-lou-surprised.png`
  - `prof-fizz/prof-fizz-surprised.png`
  - **Cause**: The image-generation service returned `HTTP 429 RESOURCE_EXHAUSTED` (5-hour quota limit) after generating 13 sprites. These two files were intentionally **not** fabricated or duplicated from other poses and should be generated once the quota resets.
