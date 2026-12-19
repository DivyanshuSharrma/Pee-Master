# Game Design Document — PEE MASTER

## Experience pillars
1. **Readable skill:** players understand why a shot succeeded or failed.
2. **Playful chaos:** surprises are funny, never unfair or confusing.
3. **Fair escalation:** each new mechanic is taught before it is combined.
4. **Quick sessions:** a level is short, restart is immediate, and transitions are brisk.
5. **Earned expression:** coins unlock characters and cosmetics without pay-to-win.

## Core level flow
Level intro (brief objective) → setup/aim → attempt → outcome feedback → score/reward → next level or retry.

## Level grammar
Each level is composed from:
- Spawn/launch zone.
- Target zone.
- Safe playable bounds.
- Zero or more obstacle instances.
- Optional environmental modifier.
- Optional event trigger.
- Difficulty metadata and generation seed.

## Difficulty model
Difficulty is a score across independent dimensions, not a single random multiplier:
- target tolerance;
- effective travel distance;
- obstruction complexity;
- moving-object timing window;
- environmental variance;
- required precision.

Difficulty must rise gradually over rolling windows. Introduce one new mechanic at a time, then combine familiar mechanics. Include occasional relief levels to avoid monotonic frustration while keeping the long-term curve upward.

## Scoring concept
A configurable formula may combine completion time, attempts, accuracy, and optional objectives. Score/reward values must be transparent and bounded. Avoid a reward cliff that makes slower players feel stuck.

## Character design
Characters are original stylized fictional cartoons with readable silhouettes and expressive reactions. Characters are cosmetic in MVP. Avoid real-person likenesses and stereotypes.

## Humor rules
Humor comes from timing, animation, sound, environmental surprise, and exaggerated reactions. Keep it non-graphic, non-sexual, and non-targeted at protected or vulnerable groups.

## Audio
Short, layered, non-intrusive feedback for aim changes, launch, collision, success, failure, unlock, and menu navigation. All sounds can be muted independently from visual feedback.

## Tutorial
Teach angle first, then pressure/range, then obstacles, then moving hazards. Tutorials are contextual and skippable after the first explanation. Never block replay with repeated tutorial text.
