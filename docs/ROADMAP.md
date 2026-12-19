# Delivery Roadmap

## Phase 0 — Discovery and technical validation (COMPLETE)
- Phaser 3.90.0 + Vite 8 + TypeScript 6 + Capacitor 9 + Vitest + Playwright baseline verified.

## Phase 1 — Playable vertical slice (COMPLETE)
- Aiming controls, fixed-step simulation + shared preview, Level 1, pause/restart, IndexedDB persistence, unit + E2E tests verified.

## Phase 2 — Level system (COMPLETE)
- Deterministic seeded RNG, multi-dimensional difficulty model + relief levels, geometry + Phase 1 physics solvability validator, bounded retries + fallback, Level 2+ progression & seed persistence verified.

## Phase 3 — Progression (COMPLETE)
- Integer-only capped coin economy, idempotent reward breakdown UI, 5-character cosmetic catalog, Characters screen, atomic IndexedDB purchase/reward transactions, and v1→v2 save migration verified.

## Phase 4 — Content and polish (COMPLETE)
- Deterministic moving obstacles & bounded bounce surfaces integrated into physics & solvability validator.
- Non-blocking slapstick events, custom vector HUD icons, persisted Reduced-Motion toggle, contextual onboarding hints, and optimized runtime branding assets verified.

## Phase 5 — Platform hardening
- Web offline cache and static deployment rehearsal.
- Android Capacitor packaging, signed APK rehearsal, lifecycle and offline tests.
- Performance and accessibility review.

## Phase 6 — Release candidate
- Full regression, coverage, security, visual and performance audits.
- User approval before signing/release/deployment.
- Publish Web and APK only after explicit approval.
