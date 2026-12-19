import type Phaser from 'phaser';
import type { LevelDefinition, MovingObstacleSpec, RectBounds, Vec2 } from '../core/levelTypes';
import { evaluateMovingObstacleRect } from '../simulation/dynamicObstacles';

export interface BouncePadWidget {
  readonly rect: RectBounds;
  readonly triggerBounce: (reducedMotion: boolean) => void;
}

export interface MovingObstacleWidget {
  readonly spec: MovingObstacleSpec;
  readonly container: Phaser.GameObjects.Container;
}

export function renderToiletPedestal(
  scene: Phaser.Scene,
  centerX: number,
  topY: number,
  floorY: number,
  width: number
): void {
  const g = scene.add.graphics();
  g.fillStyle(0xb8cfb3, 1);
  g.lineStyle(2.5, 0x6d564c, 1);
  g.fillRoundedRect(centerX - width / 2, topY - 8, width, floorY - topY + 10, 8);
  g.strokeRoundedRect(centerX - width / 2, topY - 8, width, floorY - topY + 10, 8);
}

export function renderProceduralObstacles(scene: Phaser.Scene, level: LevelDefinition): void {
  if (level.blockers.length <= 2) {
    return;
  }
  const g = scene.add.graphics().setDepth(5);
  for (let i = 2; i < level.blockers.length; i += 1) {
    const obs = level.blockers[i];
    if (obs === undefined) {
      continue;
    }
    const fill = i % 2 === 0 ? 0x84a282 : 0xc48b5c;
    g.fillStyle(fill, 1);
    g.lineStyle(2.5, 0x6d564c, 1);
    g.fillRoundedRect(obs.x, obs.y, obs.width, obs.height, 8);
    g.strokeRoundedRect(obs.x, obs.y, obs.width, obs.height, 8);
  }
}

export function renderBounceSurfaces(scene: Phaser.Scene, level: LevelDefinition): readonly BouncePadWidget[] {
  if (level.bounceSurfaces === undefined || level.bounceSurfaces.length === 0) {
    return [];
  }
  return level.bounceSurfaces.map((surf) => {
    const cx = surf.rect.x + surf.rect.width / 2;
    const cy = surf.rect.y + surf.rect.height / 2;
    const container = scene.add.container(cx, cy).setDepth(6);
    const body = scene.add
      .rectangle(0, 0, surf.rect.width, surf.rect.height, 0x7ac12b)
      .setStrokeStyle(2.5, 0x6d564c);
    const stripe = scene.add.rectangle(0, -surf.rect.height / 2 + 5, Math.max(8, surf.rect.width - 12), 5, 0xf9c823);
    container.add([body, stripe]);

    const triggerBounce = (reducedMotion: boolean): void => {
      if (reducedMotion || !container.active) {
        return;
      }
      scene.tweens.killTweensOf(container);
      container.setScale(1.08, 0.72);
      scene.tweens.add({
        targets: container,
        scaleX: 1,
        scaleY: 1,
        duration: 210,
        ease: 'Back.easeOut'
      });
    };

    return { rect: surf.rect, triggerBounce };
  });
}

export function createMovingObstacleSprites(
  scene: Phaser.Scene,
  specs: readonly MovingObstacleSpec[]
): readonly MovingObstacleWidget[] {
  return specs.map((spec) => {
    const r = evaluateMovingObstacleRect(spec, 0);
    const container = scene.add.container(r.x + r.width / 2, r.y + r.height / 2).setDepth(6);
    const rect = scene.add.rectangle(0, 0, r.width, r.height, 0xf6b2c6).setStrokeStyle(2.5, 0x6d564c);
    const badge = scene.add.circle(0, 0, 5, 0xf9c823).setStrokeStyle(1.5, 0x6d564c);
    container.add([rect, badge]);
    return { spec, container };
  });
}

export function findNearestBouncePad(
  pads: readonly BouncePadWidget[],
  point: Vec2
): BouncePadWidget | null {
  let best: BouncePadWidget | null = null;
  let bestDist = Infinity;
  for (const pad of pads) {
    const cx = pad.rect.x + pad.rect.width / 2;
    const cy = pad.rect.y + pad.rect.height / 2;
    const d = Math.hypot(point.x - cx, point.y - cy);
    if (d < bestDist) {
      bestDist = d;
      best = pad;
    }
  }
  return best;
}
