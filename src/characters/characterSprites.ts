import type Phaser from 'phaser';
import { DEFAULT_CHARACTER_ID } from './characterCatalog';

export type CharacterExpression = 'idle' | 'happy' | 'surprised' | 'shoot';

export interface CharacterSpriteAsset {
  readonly key: string;
  readonly url: string;
}

const CHARACTER_SPRITE_MANIFEST: Record<
  string,
  Partial<Record<CharacterExpression, string>> & { readonly idle: string }
> = {
  'sunny-boy': {
    idle: '/assets/characters/sunny/sunny-idle.png',
    happy: '/assets/characters/sunny/sunny-happy.png',
    surprised: '/assets/characters/sunny/sunny-surprised.png',
    shoot: '/assets/characters/sunny/sunny-shoot.png'
  },
  'chill-lou': {
    idle: '/assets/characters/chill-lou/chill-lou-idle.png',
    happy: '/assets/characters/chill-lou/chill-lou-happy.png',
    shoot: '/assets/characters/chill-lou/chill-lou-shoot.png'
  },
  'captain-flush': {
    idle: '/assets/characters/capt-flush/capt-flush-idle.png',
    happy: '/assets/characters/capt-flush/capt-flush-happy.png',
    surprised: '/assets/characters/capt-flush/capt-flush-surprised.png',
    shoot: '/assets/characters/capt-flush/capt-flush-shoot.png'
  },
  'disco-ray': {
    idle: '/assets/characters/disco-ray/disco-ray-idle.png',
    happy: '/assets/characters/disco-ray/disco-ray-happy.png',
    surprised: '/assets/characters/disco-ray/disco-ray-surprised.png',
    shoot: '/assets/characters/disco-ray/disco-ray-shoot.png'
  },
  'prof-fizz': {
    idle: '/assets/characters/prof-fizz/prof-fizz-idle.png',
    happy: '/assets/characters/prof-fizz/prof-fizz-happy.png',
    shoot: '/assets/characters/prof-fizz/prof-fizz-shoot.png'
  }
};

export function makeCharacterTextureKey(characterId: string, expression: CharacterExpression): string {
  return `char-${characterId}-${expression}`;
}

/**
 * Resolves the Phaser texture key for a character and expression,
 * falling back to `idle` if a specific expression sprite is unavailable.
 */
export function getCharacterTextureKey(
  characterId: string,
  expression: CharacterExpression = 'idle'
): string {
  const resolvedId = characterId in CHARACTER_SPRITE_MANIFEST ? characterId : DEFAULT_CHARACTER_ID;
  const entry = CHARACTER_SPRITE_MANIFEST[resolvedId] ?? CHARACTER_SPRITE_MANIFEST[DEFAULT_CHARACTER_ID];
  const resolvedExpression: CharacterExpression =
    entry !== undefined && entry[expression] !== undefined ? expression : 'idle';
  return makeCharacterTextureKey(resolvedId, resolvedExpression);
}

/**
 * Lists all bundled character PNG sprite assets for preloading.
 */
export function listCharacterSpriteAssets(): readonly CharacterSpriteAsset[] {
  const assets: CharacterSpriteAsset[] = [];
  for (const [characterId, expressions] of Object.entries(CHARACTER_SPRITE_MANIFEST)) {
    for (const [expression, url] of Object.entries(expressions) as [CharacterExpression, string][]) {
      assets.push({
        key: makeCharacterTextureKey(characterId, expression),
        url
      });
    }
  }
  return assets;
}

/**
 * Preloads any missing character sprite textures into the given Phaser scene.
 */
export function preloadCharacterSprites(scene: Pick<Phaser.Scene, 'load' | 'textures'>): void {
  for (const asset of listCharacterSpriteAssets()) {
    if (!scene.textures.exists(asset.key)) {
      scene.load.image(asset.key, asset.url);
    }
  }
}
