import type Phaser from 'phaser';
import type { Vec2 } from '../core/levelTypes';
import { resolveSlapstickEffect, type SlapstickEventKind } from '../events/slapstickEvents';
import { ParticlePool } from './ParticlePool';

/**
 * Renders non-blocking, pooled cartoon slapstick reactions without altering physics.
 */
export class SlapstickEffects {
  private readonly scene: Phaser.Scene;
  private readonly pool: ParticlePool;
  private reducedMotion = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.pool = new ParticlePool(scene);
  }

  setReducedMotion(enabled: boolean): void {
    this.reducedMotion = enabled;
    this.pool.setReducedMotion(enabled);
  }

  emitCoinCelebration(origin: Vec2): void {
    this.pool.emitCoinBurst(origin, 12);
    this.pool.emitImpactWave(origin, 0xf9c823, 52);
  }

  trigger(kind: SlapstickEventKind, point: Vec2, attemptsUsed = 1): void {
    const plan = resolveSlapstickEffect(kind, this.reducedMotion, attemptsUsed);
    if (plan.shakeIntensity > 0) {
      this.scene.cameras.main.shake(120, plan.shakeIntensity);
    }

    if (kind === 'target_splash') {
      this.pool.emitTargetHit(point);
    } else if (kind === 'bounce_boing') {
      this.pool.emitBounceSparks(point);
    } else if (kind === 'miss_splat') {
      this.pool.emitMissImpact(point);
    } else if (plan.particleCount > 0) {
      this.pool.emitDroplets(point, plan.particleCount, 0xf9c823, 28);
    }

    if (plan.caption.length > 0) {
      this.spawnCaption(point.x, point.y - 26, plan.caption);
    }
    if (plan.showCatPeek) {
      this.spawnCatPeek();
    }
  }

  private spawnCaption(x: number, y: number, text: string): void {
    const clampedX = Math.min(1160, Math.max(120, x));
    const clampedY = Math.min(520, Math.max(120, y));
    const label = this.scene.add
      .text(clampedX, clampedY, text, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#f9c823',
        stroke: '#2a1d17',
        strokeThickness: 5
      })
      .setOrigin(0.5)
      .setDepth(24);

    if (this.reducedMotion) {
      this.scene.time.delayedCall(450, () => {
        if (label.active) {
          label.destroy();
        }
      });
      return;
    }

    this.scene.tweens.add({
      targets: label,
      y: clampedY - 28,
      scale: 1.08,
      alpha: 0,
      duration: 520,
      ease: 'Quad.easeOut',
      onComplete: () => {
        label.destroy();
      }
    });
  }

  private spawnCatPeek(): void {
    const cat = this.scene.add.container(354, 215).setDepth(4);
    const g = this.scene.add.graphics();
    g.fillStyle(0xf6b2c6, 1);
    g.lineStyle(3, 0x2a1d17, 1);
    g.fillCircle(0, 0, 22);
    g.strokeCircle(0, 0, 22);
    g.fillTriangle(-18, -12, -22, -32, -4, -18);
    g.strokeTriangle(-18, -12, -22, -32, -4, -18);
    g.fillTriangle(18, -12, 22, -32, 4, -18);
    g.strokeTriangle(18, -12, 22, -32, 4, -18);
    g.fillStyle(0x2a1d17, 1);
    g.fillCircle(-7, -2, 3);
    g.fillCircle(7, -2, 3);
    cat.add(g);

    this.scene.tweens.add({
      targets: cat,
      y: 196,
      duration: 240,
      yoyo: true,
      hold: 420,
      onComplete: () => {
        cat.destroy();
      }
    });
  }
}
