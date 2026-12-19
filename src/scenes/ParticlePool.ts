import Phaser from 'phaser';
import { ANIMATION_CONFIG } from '../config/animationConfig';
import type { Vec2 } from '../core/levelTypes';

const CONFETTI_COLORS = [0xf9c823, 0x7ac12b, 0xf06292, 0x9bd7ea, 0xf6b2c6] as const;

/**
 * Bounded, reusable particle & impact wave pool with automatic scene cleanup.
 */
export class ParticlePool {
  private readonly scene: Phaser.Scene;
  private readonly circles: Phaser.GameObjects.Arc[] = [];
  private readonly rects: Phaser.GameObjects.Rectangle[] = [];
  private circleCursor = 0;
  private rectCursor = 0;
  private reducedMotion = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const circleCap = Math.floor(ANIMATION_CONFIG.particlePoolSize * 0.7);
    const rectCap = ANIMATION_CONFIG.particlePoolSize - circleCap;

    for (let i = 0; i < circleCap; i += 1) {
      const c = scene.add.circle(-200, -200, 5, 0xf9c823).setDepth(22).setVisible(false);
      this.circles.push(c);
    }
    for (let i = 0; i < rectCap; i += 1) {
      const r = scene.add.rectangle(-200, -200, 10, 6, 0xf9c823).setDepth(23).setVisible(false);
      this.rects.push(r);
    }
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.destroyAll();
    });
  }

  setReducedMotion(enabled: boolean): void {
    this.reducedMotion = enabled;
  }

  emitDroplets(origin: Vec2, count: number, color: number, spreadPx = 38): void {
    const actualCount = this.scaleCount(count);
    for (let i = 0; i < actualCount; i += 1) {
      const c = this.acquireCircle();
      const angle = -Math.PI + (i / Math.max(1, actualCount - 1)) * Math.PI;
      const dist = spreadPx * (0.55 + (i % 3) * 0.3);
      c.setPosition(origin.x, origin.y)
        .setRadius(4 + (i % 3))
        .setFillStyle(color, 1)
        .setStrokeStyle(2, 0x2a1d17)
        .setAlpha(1)
        .setScale(1)
        .setVisible(true);

      this.scene.tweens.add({
        targets: c,
        x: origin.x + Math.cos(angle) * dist,
        y: origin.y + Math.sin(angle) * dist - 10,
        alpha: 0,
        scale: 0.4,
        duration: this.reducedMotion ? 160 : 300,
        ease: 'Quad.easeOut',
        onComplete: () => {
          c.setVisible(false);
        }
      });
    }
  }

  emitImpactWave(origin: Vec2, color: number, maxRadius = 46): void {
    const wave = this.acquireCircle();
    wave
      .setPosition(origin.x, origin.y)
      .setRadius(8)
      .setFillStyle(color, 0)
      .setStrokeStyle(4, color, 0.9)
      .setAlpha(0.95)
      .setScale(1)
      .setVisible(true);

    this.scene.tweens.add({
      targets: wave,
      scale: maxRadius / 8,
      alpha: 0,
      duration: this.reducedMotion ? 150 : 280,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        wave.setVisible(false);
      }
    });
  }

  emitBounceSparks(origin: Vec2): void {
    this.emitImpactWave(origin, 0x7ac12b, 38);
    this.emitDroplets(origin, 8, 0xf9c823, 44);
  }

  emitTargetHit(origin: Vec2): void {
    this.emitImpactWave(origin, 0x9bd7ea, 56);
    this.emitDroplets(origin, 12, 0x9bd7ea, 54);
    this.emitVictoryConfetti(origin);
  }

  emitMissImpact(origin: Vec2): void {
    this.emitImpactWave(origin, 0xf9c823, 34);
    this.emitDroplets(origin, 8, 0xf9c823, 36);
  }

  emitCoinBurst(origin: Vec2, count = 10): void {
    const actualCount = this.scaleCount(count);
    for (let i = 0; i < actualCount; i += 1) {
      const coin = this.acquireCircle();
      const angle = (i / Math.max(1, actualCount)) * Math.PI * 2;
      const dist = 36 + (i % 3) * 18;
      coin
        .setPosition(origin.x, origin.y)
        .setRadius(7)
        .setFillStyle(0xf9c823, 1)
        .setStrokeStyle(2, 0x2a1d17)
        .setAlpha(1)
        .setScale(1)
        .setVisible(true);

      this.scene.tweens.add({
        targets: coin,
        x: origin.x + Math.cos(angle) * dist,
        y: origin.y + Math.sin(angle) * dist - 22,
        alpha: 0,
        duration: this.reducedMotion ? 180 : 420,
        ease: 'Quad.easeOut',
        onComplete: () => {
          coin.setVisible(false);
        }
      });
    }
  }

  emitVictoryConfetti(origin: Vec2): void {
    const actualCount = this.scaleCount(ANIMATION_CONFIG.victoryConfettiCount);
    for (let i = 0; i < actualCount; i += 1) {
      const piece = this.acquireRect();
      const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length] ?? 0xf9c823;
      const spreadX = ((i % 7) - 3) * 28;
      const riseY = 60 + (i % 4) * 24;
      piece
        .setPosition(origin.x, origin.y - 10)
        .setFillStyle(color, 1)
        .setStrokeStyle(1, 0x2a1d17)
        .setAngle((i * 37) % 360)
        .setAlpha(1)
        .setVisible(true);

      this.scene.tweens.add({
        targets: piece,
        x: origin.x + spreadX,
        y: origin.y - riseY + 130,
        angle: piece.angle + (i % 2 === 0 ? 180 : -180),
        alpha: 0,
        duration: this.reducedMotion ? 220 : 680,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          piece.setVisible(false);
        }
      });
    }
  }

  private scaleCount(count: number): number {
    if (!this.reducedMotion) {
      return count;
    }
    return Math.max(1, Math.round(count * ANIMATION_CONFIG.reducedMotionParticleScale));
  }

  private acquireCircle(): Phaser.GameObjects.Arc {
    const item = this.circles[this.circleCursor];
    this.circleCursor = (this.circleCursor + 1) % this.circles.length;
    if (item === undefined) {
      throw new Error('Circle pool uninitialized');
    }
    this.scene.tweens.killTweensOf(item);
    return item;
  }

  private acquireRect(): Phaser.GameObjects.Rectangle {
    const item = this.rects[this.rectCursor];
    this.rectCursor = (this.rectCursor + 1) % this.rects.length;
    if (item === undefined) {
      throw new Error('Rect pool uninitialized');
    }
    this.scene.tweens.killTweensOf(item);
    return item;
  }

  private destroyAll(): void {
    for (const c of this.circles) {
      if (c.active) {
        c.destroy();
      }
    }
    for (const r of this.rects) {
      if (r.active) {
        r.destroy();
      }
    }
    this.circles.length = 0;
    this.rects.length = 0;
  }
}
