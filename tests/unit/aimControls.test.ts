import { describe, expect, it } from 'vitest';
import { GAMEPLAY_CONFIG } from '../../src/config/gameplayConfig';
import {
  clampFinite,
  createDefaultAimState,
  nudgeAimAngle,
  nudgeAimPressure,
  setAimAngle,
  setAimPressure
} from '../../src/simulation/aimControls';

describe('aimControls', () => {
  it('clamps finite values and falls back on NaN or Infinity', () => {
    expect(clampFinite(50, 10, 80, 45)).toBe(50);
    expect(clampFinite(-5, 10, 80, 45)).toBe(10);
    expect(clampFinite(120, 10, 80, 45)).toBe(80);
    expect(clampFinite(Number.NaN, 10, 80, 45)).toBe(45);
    expect(clampFinite(Number.POSITIVE_INFINITY, 10, 80, 45)).toBe(45);
  });

  it('creates default aim state within configured bounds', () => {
    const aim = createDefaultAimState();
    expect(aim.angleDeg).toBe(GAMEPLAY_CONFIG.defaultAngleDeg);
    expect(aim.pressurePct).toBe(GAMEPLAY_CONFIG.defaultPressurePct);
  });

  it('clamps and nudges angle and pressure deterministically', () => {
    let aim = createDefaultAimState();
    aim = setAimAngle(aim, 999);
    expect(aim.angleDeg).toBe(GAMEPLAY_CONFIG.angleMaxDeg);

    aim = setAimAngle(aim, -50);
    expect(aim.angleDeg).toBe(GAMEPLAY_CONFIG.angleMinDeg);

    aim = nudgeAimAngle(aim, 3);
    expect(aim.angleDeg).toBe(GAMEPLAY_CONFIG.angleMinDeg + 3 * GAMEPLAY_CONFIG.angleStepDeg);

    aim = nudgeAimAngle(aim, Number.NaN);
    expect(aim.angleDeg).toBe(GAMEPLAY_CONFIG.angleMinDeg + 3 * GAMEPLAY_CONFIG.angleStepDeg);

    aim = setAimPressure(aim, 200);
    expect(aim.pressurePct).toBe(GAMEPLAY_CONFIG.pressureMaxPct);

    aim = nudgeAimPressure(aim, -2);
    expect(aim.pressurePct).toBe(GAMEPLAY_CONFIG.pressureMaxPct - 2 * GAMEPLAY_CONFIG.pressureStepPct);

    aim = nudgeAimPressure(aim, Number.POSITIVE_INFINITY);
    expect(aim.pressurePct).toBe(GAMEPLAY_CONFIG.pressureMaxPct - 2 * GAMEPLAY_CONFIG.pressureStepPct);
  });
});
