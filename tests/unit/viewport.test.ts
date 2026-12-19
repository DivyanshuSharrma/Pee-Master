import { describe, expect, it } from 'vitest';
import { getCenteredCameraScroll } from '../../src/platform/sceneCamera';
import { computeLandscapeViewport } from '../../src/platform/viewport';

describe('computeLandscapeViewport', () => {
  it('computes exact scale 1 for 1280x720 reference viewport', () => {
    const metrics = computeLandscapeViewport(1280, 720, 1280, 720);
    expect(metrics.isLandscape).toBe(true);
    expect(metrics.scale).toBe(1);
    expect(metrics.renderedWidth).toBe(1280);
    expect(metrics.renderedHeight).toBe(720);
    expect(metrics.horizontalMargin).toBe(0);
    expect(metrics.verticalMargin).toBe(0);
  });

  it('adapts to ultrawide 2400x1080 without stretching or clipping', () => {
    const metrics = computeLandscapeViewport(2400, 1080, 1280, 720);
    expect(metrics.isLandscape).toBe(true);
    expect(metrics.scale).toBeCloseTo(1.5, 5);
    expect(metrics.renderedWidth).toBeCloseTo(1920, 5);
    expect(metrics.renderedHeight).toBeCloseTo(1080, 5);
    expect(metrics.horizontalMargin).toBeCloseTo(240, 5);
    expect(metrics.verticalMargin).toBe(0);
  });

  it('adapts to 16:10 (1280x800) with symmetric vertical margin', () => {
    const metrics = computeLandscapeViewport(1280, 800, 1280, 720);
    expect(metrics.isLandscape).toBe(true);
    expect(metrics.scale).toBe(1);
    expect(metrics.horizontalMargin).toBe(0);
    expect(metrics.verticalMargin).toBe(40);
  });

  it('flags portrait viewports with isLandscape false', () => {
    const metrics = computeLandscapeViewport(720, 1280, 1280, 720);
    expect(metrics.isLandscape).toBe(false);
    expect(metrics.scale).toBeCloseTo(720 / 1280, 5);
  });

  it('throws RangeError for non-finite or non-positive dimensions', () => {
    expect(() => computeLandscapeViewport(0, 720, 1280, 720)).toThrow(RangeError);
    expect(() => computeLandscapeViewport(1280, -1, 1280, 720)).toThrow(RangeError);
    expect(() => computeLandscapeViewport(Number.NaN, 720, 1280, 720)).toThrow(RangeError);
    expect(() => computeLandscapeViewport(1280, 720, Number.POSITIVE_INFINITY, 720)).toThrow(RangeError);
  });

  it('centers the 1280x720 playfield camera on expanded ultrawide or tall viewports', () => {
    expect(getCenteredCameraScroll(1280, 720)).toEqual({ scrollX: 0, scrollY: 0 });
    expect(getCenteredCameraScroll(1600, 720)).toEqual({ scrollX: -160, scrollY: 0 });
    expect(getCenteredCameraScroll(1280, 900)).toEqual({ scrollX: 0, scrollY: -90 });
  });
});
