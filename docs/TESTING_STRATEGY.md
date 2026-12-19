# Testing Strategy

## Quality gates
- 95% line coverage and 90% branch coverage for measured production logic.
- Meaningful assertions tied to requirements; coverage percentages alone are insufficient.
- No test deletion, weakening, skipping, muting, or brittle implementation-coupled assertions to get green.
- Any exclusion must be narrow, justified, documented, and reviewed.
- Typecheck, lint, build, and static analysis must pass.

## Implemented Test Suites (Phase 0–2)
1. **Unit & Property-Style Tests (Vitest + v8 Coverage)**:
   - `tests/unit/seededRng.test.ts`, `tests/unit/difficultyModel.test.ts`, `tests/unit/levelValidator.test.ts`, `tests/unit/levelGenerator.test.ts` (determinism, 25-level solvability corpus, relief levels, fallback, cache bounds).
   - `tests/unit/physicsSim.test.ts`, `tests/unit/collision.test.ts`, `tests/unit/aimControls.test.ts` (preview-vs-launch parity, swept collision priority, boundary clamping).
   - `tests/unit/storageTypes.test.ts`, `tests/unit/indexedDbStorage.test.ts`, `tests/unit/progressService.test.ts`, `tests/unit/viewport.test.ts`, `tests/unit/soundEffects.test.ts`, `tests/unit/appConfig.test.ts`.
2. **E2E & Visual Regression (Playwright)**:
   - `tests/e2e/phase0.spec.ts` (landscape viewports, IndexedDB, offline Service Worker reload).
   - `tests/e2e/phase1.spec.ts` (menu, pause/resume, mid-flight pause, miss, bullseye, reload persistence).
   - `tests/e2e/phase2.spec.ts` (Level 1 → Level 2 progression, seed preservation on restart, reload persistence).

## Test data
Use deterministic seeds and named fixtures. Keep regression seeds for every discovered generation or physics bug. Avoid random flaky tests; when randomness is tested, seed it.

## Failure handling
A failed test is evidence. Reproduce, isolate, diagnose root cause, fix implementation, and rerun focused plus full suites. Never alter expected behavior without an approved product decision.
