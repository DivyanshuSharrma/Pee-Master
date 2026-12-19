# Procedural Level Generation Specification

## Implemented Architecture (`src/levels/`)
- `levelConfig.ts`: Centralized `LEVEL_GEN_CONFIG` (`generatorVersion: 1`, `maxGenerationAttempts: 24`, `reliefInterval: 5`, target bounds, obstacle bounds, wind limits, solver grid steps, and `cacheMaxEntries: 32`).
- `seededRng.ts`: `deriveLevelSeed(levelIndex, generatorVersion)` (FNV-1a/Murmur-style 32-bit hash) + `SeededRng` (Mulberry32 32-bit PRNG with `getState()` / `setState()`). Zero `Math.random()` calls.
- `difficultyModel.ts`: Multi-dimensional `buildDifficultyProfile` (`intro`, `casual`, `intermediate`, `advanced`, `master` bands; periodic relief levels every 5th level) and `scoreLevelDifficulty` (`1..100` across distance, target width, vertical offset, obstacle count, and wind magnitude).
- `levelGrammar.ts`: `generateCandidateLevel` (places target, toilet base/tank blockers, 0–3 non-overlapping procedural obstacles, and optional horizontal wind `windAccelX`) + `createFallbackLevel` (guaranteed unobstructed solvable layout).
- `levelValidator.ts`:
  - `validateLevelGeometry`: Bounds, finite checks, spawn clearance, and non-overlapping procedural obstacles.
  - `validateLevelSolvability`: Zero-allocation `testShotHitsTarget` grid search reusing exact Phase 1 `stepProjectile` + `evaluateStepCollision` (`solverAngleStepDeg: 2`, `solverPressureStepPct: 2`, requiring `minValidSolutions: 2`).
- `levelGenerator.ts`: `ProceduralLevelGenerator` orchestrating `Seed -> DifficultyProfile -> Candidate -> Geometry -> Solvability -> Bounded Retries -> Fallback -> FIFO Cache`. Level 1 preserves `LEVEL_1` compatibility.

## Known Limitations
- Moving obstacles are deferred to Phase 4; Phase 2 varies target distance/elevation/width, static bathroom obstacles, and horizontal wind (`windAccelX`).
- Solvability validation runs synchronously on level transition (measured `< 250 ms` across Levels 2–25).
