import { describe, expect, it } from 'vitest';
import { APP_CONFIG } from '../../src/config/appConfig';

describe('APP_CONFIG', () => {
  it('defines valid 16:9 landscape reference dimensions and fixed step rate', () => {
    expect(APP_CONFIG.gameTitle).toBe('PEE MASTER');
    expect(APP_CONFIG.referenceWidth).toBe(1280);
    expect(APP_CONFIG.referenceHeight).toBe(720);
    expect(APP_CONFIG.referenceWidth / APP_CONFIG.referenceHeight).toBeCloseTo(16 / 9, 5);
    expect(APP_CONFIG.fixedStepHz).toBe(60);
    expect(APP_CONFIG.storageSchemaVersion).toBe(2);
  });

  it('defines valid hex colors for the brand palette', () => {
    const hexPattern = /^#[0-9a-f]{6}$/i;
    for (const color of Object.values(APP_CONFIG.palette)) {
      expect(color).toMatch(hexPattern);
    }
  });
});
