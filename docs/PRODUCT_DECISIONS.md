# Product Decisions Register

Status: Initial decisions approved in conversation; implementation not started.

| ID | Decision | Status | Notes |
|---|---|---|---|
| PD-001 | Landscape-first game, 16:9 reference composition | LOCKED | Support wider/narrower landscape screens with safe layout adaptation. No portrait-first UX. |
| PD-002 | Ship Web and Android APK | LOCKED | Shared Phaser game core; Capacitor packages Android. |
| PD-003 | Offline-first core gameplay | LOCKED | No account, backend, or internet requirement for core loop. |
| PD-004 | Zero-cost operating constraint | LOCKED | No paid services/assets/APIs. Free-tier quotas and platform terms still apply. |
| PD-005 | Phaser 3 + TypeScript + Vite + Capacitor | PROPOSED BASELINE | Revalidate versions and compatibility during Phase 0; do not upgrade blindly. |
| PD-006 | Local save data | LOCKED | Browser IndexedDB; Android local storage through an adapter selected after a spike. |
| PD-007 | Stylized non-graphic bathroom slapstick | LOCKED | Keep visual humor playful and non-sexual. |
| PD-008 | Procedural infinite progression | LOCKED | Deterministic seeded generation with solvability validation and bounded difficulty. |
| PD-009 | No mandatory ads, telemetry, login, or cloud sync in MVP | LOCKED | Optional future scope requires explicit approval and privacy review. |
| PD-010 | Agent governance and source file limit | LOCKED | Source files strictly under 300 LOC; test integrity and honest reporting mandatory. |
| PD-011 | Coverage quality gate | LOCKED | 95% line / 90% branch for measured production logic; meaningful tests, no gaming. |
| PD-012 | No Git push/release/deploy without permission | LOCKED | Local build/test is allowed. |
| PD-013 | Human-directed original visual identity | LOCKED | No generic template aesthetic; do not claim AI-detector evasion or guarantee detection outcomes. |

## Change control
Any change to a LOCKED decision requires explicit user approval. Update this table, PRD, affected specifications, and tests before implementation.
