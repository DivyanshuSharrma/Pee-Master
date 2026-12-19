import type Phaser from 'phaser';
import type { CharacterDefinition } from '../characters/characterCatalog';

/**
 * Procedural vector fallback used only if a character sprite texture is missing.
 */
export function buildProceduralCharacterGraphics(
  scene: Phaser.Scene,
  charDef: CharacterDefinition
): Phaser.GameObjects.Graphics {
  const { palette, accessory } = charDef;
  const g = scene.add.graphics();
  const outline = 0x2a1d17;

  if (accessory === 'cape') {
    g.lineStyle(4, outline, 1);
    g.fillStyle(palette.accent, 1);
    g.fillTriangle(-24, -226, -78, -90, -10, -120);
    g.strokeTriangle(-24, -226, -78, -90, -10, -120);
  }

  g.lineStyle(4, outline, 1);
  g.fillStyle(palette.skin, 1);
  g.fillRoundedRect(-26, -98, 20, 68, 8);
  g.strokeRoundedRect(-26, -98, 20, 68, 8);
  g.fillRoundedRect(8, -98, 20, 68, 8);
  g.strokeRoundedRect(8, -98, 20, 68, 8);

  g.fillStyle(palette.shoes, 1);
  g.fillRoundedRect(-30, -34, 42, 26, 10);
  g.strokeRoundedRect(-30, -34, 42, 26, 10);
  g.fillRoundedRect(6, -34, 44, 26, 10);
  g.strokeRoundedRect(6, -34, 44, 26, 10);

  g.fillStyle(palette.shorts, 1);
  g.fillRoundedRect(-34, -150, 74, 58, 12);
  g.strokeRoundedRect(-34, -150, 74, 58, 12);

  g.fillStyle(palette.top, 1);
  g.fillRoundedRect(-30, -238, 66, 92, 16);
  g.strokeRoundedRect(-30, -238, 66, 92, 16);

  g.fillStyle(palette.skin, 1);
  g.fillCircle(6, -296, 54);
  g.strokeCircle(6, -296, 54);

  g.fillStyle(palette.hair, 1);
  if (accessory === 'afro') {
    g.fillCircle(0, -338, 56);
    g.strokeCircle(0, -338, 56);
  } else {
    g.fillEllipse(-4, -346, 114, 56);
    g.strokeEllipse(-4, -346, 114, 56);
    g.fillTriangle(-56, -340, -76, -310, -40, -315);
    g.strokeTriangle(-56, -340, -76, -310, -40, -315);
    g.fillTriangle(30, -365, 68, -350, 38, -330);
    g.strokeTriangle(30, -365, 68, -350, 38, -330);
  }

  if (accessory === 'shades') {
    g.fillStyle(0x2a1d17, 1);
    g.fillRoundedRect(-6, -306, 26, 18, 4);
    g.fillRoundedRect(24, -306, 26, 18, 4);
    g.lineBetween(18, -298, 26, -298);
  } else {
    g.fillStyle(0xffffff, 1);
    g.fillEllipse(8, -294, 24, 20);
    g.strokeEllipse(8, -294, 24, 20);
    g.fillEllipse(34, -294, 22, 18);
    g.strokeEllipse(34, -294, 22, 18);
    g.fillStyle(outline, 1);
    g.fillCircle(12, -294, 6);
    g.fillCircle(37, -294, 6);
    if (accessory === 'goggles') {
      g.lineStyle(4, palette.accent, 1);
      g.strokeEllipse(8, -294, 28, 24);
      g.strokeEllipse(34, -294, 26, 22);
    }
  }

  g.lineStyle(5, outline, 1);
  g.lineBetween(-4, -312, 18, -306);
  g.lineBetween(24, -306, 44, -314);

  g.fillStyle(0xe87b64, 1);
  g.fillEllipse(28, -280, 16, 11);
  g.fillStyle(0xffffff, 1);
  g.lineStyle(3, outline, 1);
  g.fillRoundedRect(4, -266, 34, 14, 7);
  g.strokeRoundedRect(4, -266, 34, 14, 7);

  return g;
}
