import type Phaser from 'phaser';
import { DEFAULT_CHARACTER_ID, getCharacterById } from '../characters/characterCatalog';
import { type CharacterExpression, getCharacterTextureKey } from '../characters/characterSprites';
import type { LevelDefinition, Vec2 } from '../core/levelTypes';
import { evaluateMovingObstacleRect } from '../simulation/dynamicObstacles';
import { CharacterRig } from './CharacterRig';
import {
  createMovingObstacleSprites,
  findNearestBouncePad,
  renderBounceSurfaces,
  renderProceduralObstacles,
  renderToiletPedestal
} from './ObstacleRenderer';
import { buildProceduralCharacterGraphics } from './proceduralCharacterFallback';

export interface PlayfieldActors {
  readonly characterContainer: Phaser.GameObjects.Container;
  readonly toiletContainer: Phaser.GameObjects.Container;
  readonly updateDynamicObstacles: (elapsedSec: number) => void;
  readonly updateCharacterAnim: (deltaMs: number) => void;
  readonly setReducedMotion: (enabled: boolean) => void;
  readonly onAim: (angleDeg: number) => void;
  readonly onShoot: () => void;
  readonly onStopShooting: () => void;
  readonly triggerBounceAt: (point: Vec2) => void;
  readonly playWinReaction: () => void;
  readonly playMissReaction: () => void;
  readonly resetPose: () => void;
}

const CHARACTER_SPRITE_SCALE = 0.94;
const CHARACTER_SPRITE_OFFSET_Y = 12;

export function createPlayfieldActors(
  scene: Phaser.Scene,
  level: LevelDefinition,
  characterId: string = DEFAULT_CHARACTER_ID,
  initialReducedMotion = false
): PlayfieldActors {
  const charX = level.spawnOrigin.x - 16;
  const charY = level.floorY - 14;
  const characterContainer = buildCartoonCharacter(scene, charX, charY, characterId).setDepth(6);
  const rig = new CharacterRig(scene, characterContainer, characterId, initialReducedMotion);

  const toiletCenterX = level.targetOpening.x + level.targetOpening.width / 2;
  const toiletBaseY = level.targetOpening.y + level.targetOpening.height + 108;
  if (toiletBaseY < level.floorY - 4) {
    renderToiletPedestal(scene, toiletCenterX, toiletBaseY, level.floorY, level.targetOpening.width + 24);
  }
  renderProceduralObstacles(scene, level);
  const bouncePads = renderBounceSurfaces(scene, level);
  const dynamicSprites = createMovingObstacleSprites(scene, level.movingObstacles ?? []);
  const toiletContainer = buildCartoonToilet(scene, toiletCenterX, toiletBaseY);

  let reducedMotion = initialReducedMotion;

  const setReducedMotion = (enabled: boolean): void => {
    reducedMotion = enabled;
    rig.setReducedMotion(enabled);
  };

  const updateDynamicObstacles = (elapsedSec: number): void => {
    for (const entry of dynamicSprites) {
      const r = evaluateMovingObstacleRect(entry.spec, elapsedSec);
      entry.container.setPosition(r.x + r.width / 2, r.y + r.height / 2);
    }
  };

  const triggerBounceAt = (point: Vec2): void => {
    const pad = findNearestBouncePad(bouncePads, point);
    pad?.triggerBounce(reducedMotion);
  };

  const playWinReaction = (): void => {
    rig.onWin();
    if (reducedMotion) {
      return;
    }
    scene.tweens.add({
      targets: toiletContainer,
      angle: 5,
      scaleY: 0.94,
      duration: 120,
      yoyo: true,
      repeat: 3
    });
  };

  const playMissReaction = (): void => {
    rig.onMiss();
  };

  const resetPose = (): void => {
    rig.reset();
    toiletContainer.setAngle(0).setScale(1);
    updateDynamicObstacles(0);
  };

  return {
    characterContainer,
    toiletContainer,
    updateDynamicObstacles,
    updateCharacterAnim: (deltaMs) => {
      rig.update(deltaMs);
    },
    setReducedMotion,
    onAim: (angleDeg) => {
      rig.onAim(angleDeg);
    },
    onShoot: () => {
      rig.onShoot();
    },
    onStopShooting: () => {
      rig.onStopShooting();
    },
    triggerBounceAt,
    playWinReaction,
    playMissReaction,
    resetPose
  };
}

export function buildCartoonCharacter(
  scene: Phaser.Scene,
  x: number,
  y: number,
  characterId: string = DEFAULT_CHARACTER_ID,
  expression: CharacterExpression = 'idle'
): Phaser.GameObjects.Container {
  const charDef = getCharacterById(characterId);
  const container = scene.add.container(x, y);

  const shadow = scene.add.graphics();
  shadow.fillStyle(0xd9baa7, 0.7);
  shadow.fillEllipse(0, 4, 118, 22);
  container.add(shadow);

  const textureKey = getCharacterTextureKey(charDef.id, expression);
  if (scene.textures.exists(textureKey)) {
    const sprite = scene.add
      .image(0, CHARACTER_SPRITE_OFFSET_Y, textureKey)
      .setOrigin(0.5, 0.95)
      .setScale(CHARACTER_SPRITE_SCALE);
    container.add(sprite);
    container.setData('characterSprite', sprite);
    return container;
  }

  container.add(buildProceduralCharacterGraphics(scene, charDef));
  return container;
}

function buildCartoonToilet(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Container {
  const container = scene.add.container(x, y);
  const g = scene.add.graphics();
  const outline = 0x6d564c;

  g.fillStyle(0xd9baa7, 0.7);
  g.fillEllipse(6, 4, 156, 24);
  g.lineStyle(2.5, outline, 1);
  g.fillStyle(0xfdf5f3, 1);
  g.fillRoundedRect(-44, -102, 88, 102, 18);
  g.strokeRoundedRect(-44, -102, 88, 102, 18);
  g.fillStyle(0xf5e9e6, 1);
  g.fillRoundedRect(52, -220, 52, 134, 14);
  g.strokeRoundedRect(52, -220, 52, 134, 14);
  g.fillStyle(0xfdf5f3, 1);
  g.fillEllipse(34, -190, 86, 124);
  g.strokeEllipse(34, -190, 86, 124);
  g.fillStyle(0xffffff, 1);
  g.fillCircle(14, -206, 18);
  g.strokeCircle(14, -206, 18);
  g.fillCircle(42, -204, 17);
  g.strokeCircle(42, -204, 17);
  g.fillStyle(0x4c352b, 1);
  g.fillCircle(12, -206, 6);
  g.fillCircle(40, -204, 6);
  g.fillStyle(0xc84b4b, 1);
  g.fillEllipse(26, -166, 28, 22);
  g.strokeEllipse(26, -166, 28, 22);
  g.fillStyle(0xfdf5f3, 1);
  g.fillEllipse(0, -126, 128, 36);
  g.strokeEllipse(0, -126, 128, 36);
  g.fillStyle(0x9bd7ea, 1);
  g.fillEllipse(0, -126, 98, 22);

  container.add(g);
  return container;
}
