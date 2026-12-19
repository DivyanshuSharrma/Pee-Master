---
name: physics-validation
description: Validates aiming, trajectory preview, fixed-step simulation, and collision behavior.
---
# Physics Validation

1. Read `docs/PHYSICS_SPECIFICATION.md`.
2. Confirm preview and live shot call the same simulation contract.
3. Verify fixed-step updates and bounded catch-up.
4. Test angle/pressure boundaries, target edges, obstacle corners, and non-finite values.
5. Verify pause/resume and background lifecycle behavior.
6. Verify deterministic replay using fixed inputs and seeds.
7. Add numeric assertions and regression cases.
8. Run gameplay review on target viewport/device.
9. Report tolerances, known limitations, and exact test evidence.
