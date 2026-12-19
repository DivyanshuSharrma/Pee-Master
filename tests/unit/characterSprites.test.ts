import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { CHARACTER_CATALOG, DEFAULT_CHARACTER_ID } from '../../src/characters/characterCatalog';
import {
  getCharacterTextureKey,
  listCharacterSpriteAssets,
  makeCharacterTextureKey,
  preloadCharacterSprites
} from '../../src/characters/characterSprites';

describe('characterSprites', () => {
  it('maps every catalog character to an idle sprite and valid bundled files', () => {
    const assets = listCharacterSpriteAssets();
    expect(assets.length).toBe(18);

    for (const char of CHARACTER_CATALOG) {
      const idleKey = getCharacterTextureKey(char.id, 'idle');
      expect(idleKey).toBe(makeCharacterTextureKey(char.id, 'idle'));
      expect(assets.some((a) => a.key === idleKey)).toBe(true);
    }

    for (const asset of assets) {
      const diskPath = resolve(process.cwd(), 'public', asset.url.replace(/^\//, ''));
      expect(existsSync(diskPath)).toBe(true);
    }
  });

  it('resolves expression variants and falls back to idle or default character safely', () => {
    expect(getCharacterTextureKey('sunny-boy', 'happy')).toBe('char-sunny-boy-happy');
    expect(getCharacterTextureKey('sunny-boy', 'surprised')).toBe('char-sunny-boy-surprised');
    expect(getCharacterTextureKey('chill-lou', 'happy')).toBe('char-chill-lou-happy');
    expect(getCharacterTextureKey('chill-lou', 'surprised')).toBe('char-chill-lou-idle');
    expect(getCharacterTextureKey('prof-fizz', 'surprised')).toBe('char-prof-fizz-idle');
    expect(getCharacterTextureKey('unknown-id', 'happy')).toBe(
      makeCharacterTextureKey(DEFAULT_CHARACTER_ID, 'happy')
    );
  });

  it('preloads only missing textures into a Phaser scene', () => {
    const existing = new Set<string>(['char-sunny-boy-idle']);
    const loaded: Array<{ key: string; url: string }> = [];
    const mockScene = {
      textures: {
        exists: vi.fn((key: string) => existing.has(key))
      },
      load: {
        image: vi.fn((key: string, url: string) => {
          loaded.push({ key, url });
        })
      }
    };

    preloadCharacterSprites(mockScene as unknown as Parameters<typeof preloadCharacterSprites>[0]);

    expect(loaded.length).toBe(17);
    expect(loaded.some((entry) => entry.key === 'char-sunny-boy-idle')).toBe(false);
    expect(loaded.some((entry) => entry.key === 'char-prof-fizz-happy')).toBe(true);
  });
});
