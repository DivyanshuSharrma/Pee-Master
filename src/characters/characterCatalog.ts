export type CharacterAccessory = 'none' | 'shades' | 'cape' | 'afro' | 'goggles';

export interface CharacterDefinition {
  readonly id: string;
  readonly name: string;
  readonly tagline: string;
  readonly costCoins: number;
  readonly isDefault: boolean;
  readonly palette: {
    readonly hair: number;
    readonly skin: number;
    readonly top: number;
    readonly shorts: number;
    readonly shoes: number;
    readonly accent: number;
  };
  readonly accessory: CharacterAccessory;
}

export const DEFAULT_CHARACTER_ID = 'sunny-boy';

const DEFAULT_CHARACTER: CharacterDefinition = {
  id: 'sunny-boy',
  name: 'Sunny',
  tagline: 'Original bathroom champ',
  costCoins: 0,
  isDefault: true,
  palette: {
    hair: 0x5c331e,
    skin: 0xf9c39b,
    top: 0xffffff,
    shorts: 0x7ac12b,
    shoes: 0x6eb829,
    accent: 0xf9c823
  },
  accessory: 'none'
};

/**
 * Purely cosmetic original cartoon character catalog.
 * Characters never modify physics, velocity, hitboxes, difficulty, or rewards.
 */
export const CHARACTER_CATALOG: readonly CharacterDefinition[] = [
  DEFAULT_CHARACTER,
  {
    id: 'chill-lou',
    name: 'Chill Lou',
    tagline: 'Cool under pressure',
    costCoins: 40,
    isDefault: false,
    palette: {
      hair: 0x2a1d17,
      skin: 0xe8ad82,
      top: 0xb8cfb3,
      shorts: 0x4c352b,
      shoes: 0x84a282,
      accent: 0x2a1d17
    },
    accessory: 'shades'
  },
  {
    id: 'captain-flush',
    name: 'Capt. Flush',
    tagline: 'Defender of porcelain',
    costCoins: 80,
    isDefault: false,
    palette: {
      hair: 0x8c4a27,
      skin: 0xf9c39b,
      top: 0x4a90d9,
      shorts: 0x2b5c94,
      shoes: 0xf9c823,
      accent: 0xf06292
    },
    accessory: 'cape'
  },
  {
    id: 'disco-ray',
    name: 'Disco Ray',
    tagline: 'Groovy golden arc',
    costCoins: 120,
    isDefault: false,
    palette: {
      hair: 0x3b2314,
      skin: 0xc68658,
      top: 0xf6b2c6,
      shorts: 0x7e57c2,
      shoes: 0xffffff,
      accent: 0xf9c823
    },
    accessory: 'afro'
  },
  {
    id: 'prof-fizz',
    name: 'Prof. Fizz',
    tagline: 'Calculated trajectories',
    costCoins: 160,
    isDefault: false,
    palette: {
      hair: 0xe6e0dc,
      skin: 0xf9c39b,
      top: 0xfff8f2,
      shorts: 0x84a282,
      shoes: 0x4c352b,
      accent: 0x9575cd
    },
    accessory: 'goggles'
  }
] as const;

export function getCharacterById(id: string): CharacterDefinition {
  const found = CHARACTER_CATALOG.find((c) => c.id === id);
  return found ?? DEFAULT_CHARACTER;
}

export function findCharacterExact(id: string): CharacterDefinition | null {
  return CHARACTER_CATALOG.find((c) => c.id === id) ?? null;
}

export function validateCharacterCatalog(catalog: readonly CharacterDefinition[]): boolean {
  const ids = new Set<string>();
  let defaultCount = 0;

  for (const item of catalog) {
    if (item.id.length === 0 || ids.has(item.id)) {
      return false;
    }
    ids.add(item.id);
    if (!Number.isInteger(item.costCoins) || item.costCoins < 0) {
      return false;
    }
    if (item.isDefault) {
      defaultCount += 1;
      if (item.costCoins !== 0) {
        return false;
      }
    }
  }

  return defaultCount === 1;
}
