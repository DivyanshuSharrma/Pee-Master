import type Phaser from 'phaser';
import { ANIMATION_CONFIG } from '../config/animationConfig';

export interface ButtonFeedbackOptions {
  readonly isReducedMotion?: () => boolean;
  readonly isEnabled?: () => boolean;
}

/**
 * Attaches responsive hover, press, and release micro-interactions to a Phaser target.
 */
export function attachButtonFeedback(
  scene: Phaser.Scene,
  target: Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Transform,
  onClick: () => void,
  opts: ButtonFeedbackOptions = {}
): void {
  const reduced = (): boolean => opts.isReducedMotion?.() ?? false;
  const enabled = (): boolean => opts.isEnabled?.() ?? true;

  const tweenScale = (scale: number): void => {
    if (reduced() || !target.active) {
      target.setScale(scale);
      return;
    }
    scene.tweens.killTweensOf(target);
    scene.tweens.add({
      targets: target,
      scale,
      duration: ANIMATION_CONFIG.buttonTweenMs,
      ease: 'Quad.easeOut'
    });
  };

  target.on('pointerover', () => {
    if (enabled()) {
      tweenScale(ANIMATION_CONFIG.buttonHoverScale);
    }
  });

  target.on('pointerout', () => {
    tweenScale(1);
  });

  target.on('pointerdown', () => {
    if (!enabled()) {
      return;
    }
    tweenScale(ANIMATION_CONFIG.buttonPressScale);
    onClick();
  });

  target.on('pointerup', () => {
    tweenScale(enabled() ? ANIMATION_CONFIG.buttonHoverScale : 1);
  });
}
