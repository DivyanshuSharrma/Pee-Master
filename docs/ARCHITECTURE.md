# Architecture Specification

## Baseline stack
- Phaser 3: rendering, scenes, input integration, animation, asset loading.
- TypeScript: strict typing for game logic and platform boundaries.
- Vite: development server and static web build.
- Capacitor: Android native container and APK packaging.
- Vitest: unit/integration tests.
- Playwright: browser E2E and visual checks where practical.
- IndexedDB: browser persistence.
- Android persistence: choose after a small adapter spike; prefer a local Capacitor-compatible storage implementation with a documented offline guarantee. Do not add a paid/cloud dependency.

Versions must be selected and pinned during Phase 0 after compatibility review. Do not assume latest versions are mutually compatible.

## Architectural principles
- Shared game domain; thin platform adapters.
- Deterministic domain logic separated from Phaser scene lifecycle.
- Fixed-step simulation independent from render frame rate.
- Data-driven, validated configuration.
- Explicit state transitions.
- No network calls in the core game path.
- Storage behind an interface; versioned schema and migrations.
- Feature modules own their logic and tests.
- Source files strictly below 300 LOC.

## Proposed module boundaries
- `core/`: domain types (`levelTypes.ts`), deterministic contracts.
- `simulation/`: aiming (`aimControls.ts`), trajectory, swept collision rules (`collision.ts`), fixed-step loop (`physicsSim.ts`).
- `levels/`: hand-authored `level1.ts`, `levelConfig.ts`, `seededRng.ts`, `difficultyModel.ts`, `levelGrammar.ts`, `levelValidator.ts`, `levelGenerator.ts`.
- `progression/`: integer reward calculator (`rewardCalculator.ts`), atomic transaction engine (`transactionEngine.ts`), and `ProgressService` (`progressService.ts`).
- `characters/`: cosmetic catalog & validation (`characterCatalog.ts`).
- `scenes/`: thin Phaser 3 scenes (`MenuScene.ts`, `GameScene.ts`, `CharactersScene.ts`), `gameInput.ts`, `gameStateBridge.ts`, `flightStepper.ts`, `StreamRenderer.ts`, `BathroomBackdrop.ts`, `CharacterAndToilet.ts`.
- `ui/`: `GameplayHud.ts`, `HudSliderCard.ts`, `ResultAndPauseOverlay.ts`, `CharacterCard.ts`.
- `platform/`: `viewport.ts`, `storageTypes.ts`, `saveMigration.ts`, `indexedDbStorage.ts`, `phaserConfig.ts`.
- `audio/`: offline Web Audio synthesizer (`soundEffects.ts`).
- `config/`: `appConfig.ts`, `gameplayConfig.ts`, `economyConfig.ts`.
- `tests/`: `tests/unit/`, `tests/e2e/`.

## State model
Keep distinct state for:
- app lifecycle: boot, loading, ready, suspended, error;
- game flow: menu, level intro, aiming, resolving, result, paused;
- player progression: current level, currency, unlocked cosmetics, settings;
- level runtime: seed, generation version, entities, timers, attempts.

Transitions must be explicit and tested. Do not let UI components mutate persistent progression directly.

## Simulation
- Use a fixed timestep (initial candidate 1/60 second).
- Use bounded catch-up steps after slow frames.
- Rendering interpolates between simulation states.
- Aim preview and actual shot call the same trajectory calculation.
- Use deterministic seeded randomness for level layout.
- Define numeric tolerances and collision semantics in `PHYSICS_SPECIFICATION.md`.

## Platform adapters
- Web adapter: browser input, visibility/lifecycle, IndexedDB, cache status.
- Android adapter: touch, orientation lock, app lifecycle/back button, local persistence, audio focus.
- Domain code must not import browser or Capacitor APIs directly.

## Persistence
- Storage interface with load, save, migrate, reset/export where approved.
- Save writes are atomic where supported; use temp/versioned records or transaction semantics.
- Include schema version, generator version, player progression, settings, and integrity validation.
- Recovery path for malformed or incompatible save data.
- Do not silently reset a save after parse failure; preserve a recoverable copy where possible and explain recovery to the player.

## Build and delivery
- Web build is static.
- Android shell packages the same built game assets.
- Build artifacts are reproducible from pinned dependencies and documented commands.
- APK signing secrets remain outside repository.
