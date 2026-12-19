import { GAMEPLAY_CONFIG, type GameplayConfig } from '../config/gameplayConfig';

export interface AimState {
  readonly angleDeg: number;
  readonly pressurePct: number;
}

/**
 * Clamps a numeric input into [min, max], falling back to defaultValue if non-finite.
 */
export function clampFinite(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, value));
}

export function createDefaultAimState(config: GameplayConfig = GAMEPLAY_CONFIG): AimState {
  return {
    angleDeg: clampFinite(config.defaultAngleDeg, config.angleMinDeg, config.angleMaxDeg, 45),
    pressurePct: clampFinite(config.defaultPressurePct, config.pressureMinPct, config.pressureMaxPct, 70)
  };
}

export function setAimAngle(
  state: AimState,
  nextAngleDeg: number,
  config: GameplayConfig = GAMEPLAY_CONFIG
): AimState {
  const clamped = clampFinite(
    Math.round(nextAngleDeg),
    config.angleMinDeg,
    config.angleMaxDeg,
    state.angleDeg
  );
  return { ...state, angleDeg: clamped };
}

export function setAimPressure(
  state: AimState,
  nextPressurePct: number,
  config: GameplayConfig = GAMEPLAY_CONFIG
): AimState {
  const clamped = clampFinite(
    Math.round(nextPressurePct),
    config.pressureMinPct,
    config.pressureMaxPct,
    state.pressurePct
  );
  return { ...state, pressurePct: clamped };
}

export function nudgeAimAngle(
  state: AimState,
  steps: number,
  config: GameplayConfig = GAMEPLAY_CONFIG
): AimState {
  if (!Number.isFinite(steps)) {
    return state;
  }
  return setAimAngle(state, state.angleDeg + steps * config.angleStepDeg, config);
}

export function nudgeAimPressure(
  state: AimState,
  steps: number,
  config: GameplayConfig = GAMEPLAY_CONFIG
): AimState {
  if (!Number.isFinite(steps)) {
    return state;
  }
  return setAimPressure(state, state.pressurePct + steps * config.pressureStepPct, config);
}
