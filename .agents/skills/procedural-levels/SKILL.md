---
name: procedural-levels
description: Designs and validates deterministic, fair, solvable procedural levels.
---
# Procedural Levels

1. Read `docs/LEVEL_GENERATION_SPEC.md` and the physics contract.
2. Use versioned deterministic seeds.
3. Generate from explicit grammar/templates and unlocked mechanics.
4. Validate bounds, collisions, reachable target, and solvability with gameplay-equivalent rules.
5. Enforce bounded retries and known-valid fallback.
6. Check difficulty progression over rolling windows, including relief levels.
7. Maintain a regression seed corpus.
8. Measure generation latency and test worst-case behavior.
9. Never ship a generated level that has not passed validation.
