import type Phaser from 'phaser';
import { CharacterAnimator, getPersonalityProfile } from '../characters/characterAnimator';
import { type CharacterExpression, getCharacterTextureKey } from '../characters/characterSprites';

/**
 * Drives coordinated character animation on the bundled character PNG sprites.
 */
export class CharacterRig {
  private readonly scene: Phaser.Scene;
  private readonly container: Phaser.GameObjects.Container;
  private readonly characterId: string;
  private readonly baseX: number;
  private readonly baseY: number;
  private readonly animator: CharacterAnimator;
  private idleClockMs = 0;
  private reducedMotion = false;
  private currentExpression: CharacterExpression = 'idle';

  constructor(
    scene: Phaser.Scene,
    container: Phaser.GameObjects.Container,
    characterId: string,
    reducedMotion = false
  ) {
    this.scene = scene;
    this.container = container;
    this.characterId = characterId;
    this.baseX = container.x;
    this.baseY = container.y;
    this.reducedMotion = reducedMotion;
    this.animator = new CharacterAnimator(characterId, reducedMotion);
  }

  setReducedMotion(enabled: boolean): void {
    this.reducedMotion = enabled;
    this.animator.setReducedMotion(enabled);
    if (enabled) {
      this.applyPoseImmediate();
    }
  }

  onAim(angleDeg: number): void {
    this.animator.setAimAngle(angleDeg);
    this.applyPoseImmediate();
  }

  onShoot(): void {
    this.animator.triggerShoot();
    this.applyPoseImmediate();
  }

  onStopShooting(): void {
    this.animator.stopShooting();
    this.applyPoseImmediate();
  }

  onWin(): void {
    this.animator.triggerWin();
    this.applyPoseImmediate();
  }

  onMiss(): void {
    this.animator.triggerMiss();
    this.applyPoseImmediate();
  }

  reset(): void {
    this.animator.reset();
    this.applyPoseImmediate();
  }

  update(deltaMs: number): void {
    this.idleClockMs += deltaMs;
    this.animator.step(deltaMs);
    this.applyPoseImmediate();
  }

  private applyPoseImmediate(): void {
    if (!this.container.active) {
      return;
    }
    const pose = this.animator.getPose();
    const profile = getPersonalityProfile(this.characterId);

    const idleBob =
      !this.reducedMotion && (pose.state === 'idle' || pose.state === 'blink' || pose.state === 'celebration')
        ? Math.sin((this.idleClockMs / profile.idleDurationMs) * Math.PI * 2) * profile.idleBobPx
        : 0;

    const stanceLeanAngle = pose.useShootingStance ? pose.torsoLeanDeg : pose.angleDeg;
    const stanceShiftX = pose.useShootingStance ? pose.hipShiftX : 0;
    const crouchY = pose.kneeBendPx * 0.45;

    const targetX = this.baseX + pose.offsetX + stanceShiftX;
    const targetY = this.baseY + pose.offsetY + idleBob + crouchY;
    const targetScaleX = pose.scaleX;
    const targetScaleY = pose.scaleY * (1 - pose.kneeBendPx * 0.003);
    const lerp = this.reducedMotion ? 1 : 0.38;

    this.container.x += (targetX - this.container.x) * lerp;
    this.container.y += (targetY - this.container.y) * lerp;
    this.container.scaleX += (targetScaleX - this.container.scaleX) * lerp;
    this.container.scaleY += (targetScaleY - this.container.scaleY) * lerp;
    this.container.angle += (stanceLeanAngle - this.container.angle) * lerp;

    const sprite = this.container.getData('characterSprite') as Phaser.GameObjects.Image | undefined;
    if (sprite !== undefined && sprite.active) {
      sprite.setVisible(true);
      if (pose.expression !== this.currentExpression) {
        this.currentExpression = pose.expression;
        const key = getCharacterTextureKey(this.characterId, pose.expression);
        if (this.scene.textures.exists(key)) {
          sprite.setTexture(key);
        }
      }
    }
  }
}
