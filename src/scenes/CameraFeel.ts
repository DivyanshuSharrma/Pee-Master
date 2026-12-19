import Phaser from 'phaser';
import { ANIMATION_CONFIG } from '../config/animationConfig';
import { APP_CONFIG } from '../config/appConfig';
import type { Vec2 } from '../core/levelTypes';
import { getCenteredCameraScroll } from '../platform/sceneCamera';

/**
 * Controlled camera follow, hit-stop, and win emphasis respecting Reduced-Motion.
 */
export class CameraFeel {
  private readonly scene: Phaser.Scene;
  private reducedMotion = false;
  private hitStopRemainingMs = 0;

  constructor(scene: Phaser.Scene, reducedMotion = false) {
    this.scene = scene;
    this.reducedMotion = reducedMotion;
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.hitStopRemainingMs = 0;
    });
  }

  setReducedMotion(enabled: boolean): void {
    this.reducedMotion = enabled;
    if (enabled) {
      this.reset();
    }
  }

  triggerHitStop(durationMs = ANIMATION_CONFIG.hitStopMs): void {
    if (this.reducedMotion) {
      return;
    }
    this.hitStopRemainingMs = Math.max(this.hitStopRemainingMs, durationMs);
  }

  consumeHitStop(deltaMs: number): boolean {
    if (this.hitStopRemainingMs <= 0) {
      return false;
    }
    this.hitStopRemainingMs = Math.max(0, this.hitStopRemainingMs - deltaMs);
    return true;
  }

  followProjectile(point: Vec2): void {
    if (this.reducedMotion) {
      return;
    }
    const cam = this.scene.cameras.main;
    const base = getCenteredCameraScroll(cam.width, cam.height);
    const normX = (point.x / APP_CONFIG.referenceWidth - 0.5) * 2;
    const normY = (point.y / APP_CONFIG.referenceHeight - 0.5) * 2;
    const targetScrollX = base.scrollX + Math.max(-24, Math.min(24, normX * ANIMATION_CONFIG.cameraFollowOffsetPx));
    const targetScrollY = base.scrollY + Math.max(-14, Math.min(14, normY * (ANIMATION_CONFIG.cameraFollowOffsetPx * 0.5)));
    cam.scrollX += (targetScrollX - cam.scrollX) * 0.12;
    cam.scrollY += (targetScrollY - cam.scrollY) * 0.12;
  }

  emphasizeWin(): void {
    this.reset();
  }

  reset(): void {
    this.hitStopRemainingMs = 0;
    const cam = this.scene.cameras.main as Phaser.Cameras.Scene2D.Camera | undefined;
    if (cam === undefined) {
      return;
    }
    this.scene.tweens.killTweensOf(cam);
    const base = getCenteredCameraScroll(cam.width, cam.height);
    cam.setZoom(1);
    cam.setScroll(base.scrollX, base.scrollY);
  }
}
