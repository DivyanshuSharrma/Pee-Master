import { describe, expect, it } from 'vitest';
import {
  CHARACTER_CATALOG,
  DEFAULT_CHARACTER_ID,
  findCharacterExact,
  getCharacterById,
  validateCharacterCatalog
} from '../../src/characters/characterCatalog';

describe('characterCatalog', () => {
  it('validates the production catalog with unique IDs and one free default', () => {
    expect(validateCharacterCatalog(CHARACTER_CATALOG)).toBe(true);
    const defaultChar = getCharacterById(DEFAULT_CHARACTER_ID);
    expect(defaultChar.isDefault).toBe(true);
    expect(defaultChar.costCoins).toBe(0);

    expect(getCharacterById('non-existent').id).toBe(DEFAULT_CHARACTER_ID);
    expect(findCharacterExact('non-existent')).toBeNull();
    expect(findCharacterExact('chill-lou')?.costCoins).toBeGreaterThan(0);
  });

  it('rejects duplicate IDs, negative prices, or multiple/paid defaults', () => {
    const base = CHARACTER_CATALOG[0];
    if (base === undefined) {
      throw new Error('Missing default character');
    }
    expect(validateCharacterCatalog([base, base])).toBe(false);
    expect(validateCharacterCatalog([{ ...base, costCoins: 10 }])).toBe(false);
    expect(validateCharacterCatalog([{ ...base, isDefault: false, costCoins: -5 }])).toBe(false);
  });
});
