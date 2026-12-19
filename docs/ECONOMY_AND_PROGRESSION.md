# Economy, Character Catalog & Atomic Persistence — PEE MASTER

## 1. Coin Economy Formula (`src/config/economyConfig.ts`, `src/progression/rewardCalculator.ts`)
All currency values are **integer-only** (`Math.floor` / `Math.min`):
- **Base completion**: `25` coins
- **Accuracy bonus**: `floor((accuracyPct * 20) / 100)` (0–20 coins)
- **Star bonus**: `starsEarned * 10` (0–30 coins)
- **Attempt bonus**: `15` coins for 1st-try clear, `5` coins for `<= 3` tries, `0` otherwise
- **Total level reward cap**: `min(80, base + accuracy + stars + attempt)`
- **Failed / Replay attempts**: Failed shots award `0` coins. Each level's reward is keyed by `level-clear:<levelId>` in `claimedRewardIds`, ensuring coins are granted **once per level** (idempotent against reloads, replays, and duplicate callbacks).

## 2. Character Catalog (`src/characters/characterCatalog.ts`)
Purely cosmetic cartoon characters (no physics, velocity, hitbox, difficulty, or reward modifiers):
| ID | Name | Cost | Accessory | Default |
|---|---|---:|---|---|
| `sunny-boy` | Sunny | 0 | None | Yes |
| `chill-lou` | Chill Lou | 40 | Shades | No |
| `captain-flush` | Capt. Flush | 80 | Cape | No |
| `disco-ray` | Disco Ray | 120 | Afro | No |
| `prof-fizz` | Prof. Fizz | 160 | Goggles | No |

## 3. Atomic Transactions & Schema Migration
- **Schema v1 → v2 (`src/platform/saveMigration.ts`)**: Preserves `lastVisitedLevel`, `highestUnlockedLevel`, `generatorVersion`, `bestStarsLevel1`, `bestStarsByLevel`, `levelSeeds`, and `soundMuted`, initializing `coinBalance: 0`, `unlockedCharacterIds: ['sunny-boy']`, `selectedCharacterId: 'sunny-boy'`, and `claimedRewardIds: []`.
- **Atomic IndexedDB Writes (`src/platform/indexedDbStorage.ts`, `src/progression/transactionEngine.ts`)**: `updateAtomically` executes read → validate/migrate → mutate → validate → write inside a **single `readwrite` IndexedDB transaction** serialized by an in-memory promise queue (`txQueue`), preventing concurrent double-spends or partial deductions.
