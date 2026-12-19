import type Phaser from 'phaser';
import { attachButtonFeedback } from './uiFeedback';

export interface OnboardingHint {
  readonly id: string;
  readonly message: string;
}

const OUTLINE = 0x6d564c;

/**
 * Non-blocking, skippable contextual hint pill positioned safely below top HUD.
 */
export class OnboardingToast {
  private readonly container: Phaser.GameObjects.Container;
  private readonly messageText: Phaser.GameObjects.Text;
  private currentHintId: string | null = null;

  constructor(
    scene: Phaser.Scene,
    onDismiss: (hintId: string) => void,
    onSkipAll: () => void
  ) {
    this.container = scene.add.container(640, 108).setDepth(35).setVisible(false);

    const g = scene.add.graphics();
    g.fillStyle(OUTLINE, 0.18);
    g.fillRoundedRect(-370, -19, 740, 44, 22);
    g.lineStyle(2, OUTLINE, 1);
    g.fillStyle(0xfefaf3, 1);
    g.fillRoundedRect(-370, -22, 740, 44, 22);
    g.strokeRoundedRect(-370, -22, 740, 44, 22);
    // Pill button fills
    g.lineStyle(2, OUTLINE, 1);
    g.fillStyle(0x7ac12b, 1);
    g.fillRoundedRect(184, -15, 88, 30, 15);
    g.strokeRoundedRect(184, -15, 88, 30, 15);
    g.fillStyle(0xf6e2e9, 1);
    g.fillRoundedRect(282, -15, 80, 30, 15);
    g.strokeRoundedRect(282, -15, 80, 30, 15);

    this.messageText = scene.add
      .text(-348, 0, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#2a1d17'
      })
      .setOrigin(0, 0.5);

    const okBg = scene.add.rectangle(228, 0, 88, 30, 0x000000, 0).setInteractive({ useHandCursor: true });
    const okLabel = scene.add
      .text(228, 0, 'Got it', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ffffff'
      })
      .setOrigin(0.5);

    const skipBg = scene.add.rectangle(322, 0, 80, 30, 0x000000, 0).setInteractive({ useHandCursor: true });
    const skipLabel = scene.add
      .text(322, 0, 'Skip', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#2a1d17'
      })
      .setOrigin(0.5);

    attachButtonFeedback(scene, okBg, () => {
      if (this.currentHintId !== null) {
        onDismiss(this.currentHintId);
      }
      this.hide();
    });

    attachButtonFeedback(scene, skipBg, () => {
      onSkipAll();
      this.hide();
    });

    this.container.add([g, this.messageText, okBg, okLabel, skipBg, skipLabel]);
  }

  show(hint: OnboardingHint): void {
    this.currentHintId = hint.id;
    this.messageText.setText(hint.message);
    this.container.setVisible(true);
  }

  hide(): void {
    this.currentHintId = null;
    this.container.setVisible(false);
  }
}
