import { describe, expect, it } from 'vitest';
import { LEVEL_1 } from '../../src/levels/level1';
import { evaluateStepCollision, intersectSegmentRect } from '../../src/simulation/collision';

describe('collision', () => {
  it('detects swept segment intersection and misses accurately', () => {
    const rect = { x: 100, y: 100, width: 50, height: 50 };
    const hitT = intersectSegmentRect({ x: 80, y: 125 }, { x: 160, y: 125 }, rect, 5);
    expect(hitT).not.toBeNull();
    expect(hitT).toBeGreaterThan(0);
    expect(hitT).toBeLessThan(1);

    expect(intersectSegmentRect({ x: 0, y: 50 }, { x: 200, y: 50 }, rect, 5)).toBeNull();
    expect(intersectSegmentRect({ x: 80, y: 50 }, { x: 80, y: 200 }, rect, 5)).toBeNull();
    expect(intersectSegmentRect({ x: 125, y: 80 }, { x: 125, y: 160 }, rect, 5)).not.toBeNull();
  });

  it('prioritizes target bowl, blockers, floor, and world bounds', () => {
    const targetHit = evaluateStepCollision(
      { x: 980, y: 430 },
      { x: 980, y: 480 },
      LEVEL_1,
      8
    );
    expect(targetHit.kind).toBe('target');

    const blockerHit = evaluateStepCollision(
      { x: 980, y: 540 },
      { x: 1010, y: 540 },
      LEVEL_1,
      8
    );
    expect(blockerHit.kind).toBe('blocker');

    const floorHit = evaluateStepCollision(
      { x: 500, y: 580 },
      { x: 500, y: 610 },
      LEVEL_1,
      8
    );
    expect(floorHit.kind).toBe('floor');
    expect(floorHit.point.y).toBe(LEVEL_1.floorY - 8);

    const boundsHit = evaluateStepCollision(
      { x: 1270, y: 200 },
      { x: 1310, y: 200 },
      LEVEL_1,
      8
    );
    expect(boundsHit.kind).toBe('bounds');

    const none = evaluateStepCollision({ x: 400, y: 300 }, { x: 420, y: 295 }, LEVEL_1, 8);
    expect(none.kind).toBe('none');
  });

  it('orders overlapping target and blocker colliders by earliest parametric t', () => {
    // Segment starts inside/hitting blocker[1] (x: 1058..) before reaching targetOpening (x: 938..1056)
    const blockerFirst = evaluateStepCollision(
      { x: 1090, y: 470 },
      { x: 1030, y: 470 },
      LEVEL_1,
      8
    );
    expect(blockerFirst.kind).toBe('blocker');

    // Grazing target edge without touching blocker
    const targetEdge = evaluateStepCollision(
      { x: 932, y: 430 },
      { x: 942, y: 465 },
      LEVEL_1,
      8
    );
    expect(targetEdge.kind).toBe('target');
  });
});
