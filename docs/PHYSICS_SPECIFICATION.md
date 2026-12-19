# Physics & Aiming Specification

## Design intent
Arcade readability and deterministic fairness are more important than realism. The simulated stream is an abstract stylized projectile/curve effect. No graphic or biological simulation is required.

## Player controls
- Angle: bounded angular range defined by level configuration.
- Pressure: normalized bounded control mapped to launch magnitude/range.
- Input mapping must be consistent across touch, mouse, and keyboard.
- UI must show current values and communicate control direction.
- Clamp invalid values at the domain boundary; never rely only on UI validation.

## Simulation contract
- Fixed timestep `1/60 s` (`GAMEPLAY_CONFIG.fixedStepSec`) with bounded catch-up (`maxCatchUpSteps: 5`).
- Preview (`simulateTrajectoryPreview`), solvability validation (`testShotHitsTarget`), and live flight (`stepActiveFlight`) all call the single shared `advanceSimulationStep` helper.
- **Dynamic Moving Obstacles (`src/simulation/dynamicObstacles.ts`)**: Deterministic sinusoidal motion (`Math.sin(elapsedSec * speedRadPerSec + phaseRad) * amplitudePx`) along horizontal or vertical axes, using conservative swept AABBs over `[prevElapsed, nextElapsed]` in `evaluateStepCollision` to prevent tunneling.
- **Bounce Surfaces**: Restitution clamped to `[0.4, 0.85]`, speed capped at `1050 px/s`, `maxBouncesPerShot: 2`, and `bounceSurfaceNudgePx: 3` to prevent infinite acceleration or repeated micro-bounces.
- Pause freezes simulation time; resume clamps delta; backgrounding pauses active gameplay.

## Required edge cases
- zero/minimum/maximum pressure;
- angle boundary values;
- target edge contact;
- obstacle corner contact;
- overlapping or touching colliders;
- moving obstacle at direction reversal;
- pause/resume during flight;
- low FPS and bounded catch-up;
- invalid/non-finite input;
- deterministic replay with seed.

## Validation
Tests must assert numeric outcomes, collision ordering, target acceptance, and deterministic replay. Do not use snapshot-only tests for core math. Physics tuning requires a recorded before/after test set and user-visible gameplay review.
