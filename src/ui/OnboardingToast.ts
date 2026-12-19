import type Phaser from 'phaser';

export interface OnboardingHint {
  readonly id: string;
  readonly message: string;
}

/**
 * Non-blocking, skippable contextual hint banner positioned safely below top HUD.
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

    const bg = scene.add.rectangle(0, 0, 740, 44, 0xfefaf3).setStrokeStyle(3, 0x2a1d17);
    this.messageText = scene.add
      .text(-350, 0, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#2a1d17'
      })
      .setOrigin(0, 0.5);

    const okBg = scene.add
      .rectangle(228, 0, 88, 30, 0x7ac12b)
      .setStrokeStyle(2, 0x2a1d17)
      .setInteractive({ useHandCursor: true });
    const okLabel = scene.add
      .text(228, 0, 'Got it', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ffffff'
      })
      .setOrigin(0.5);

    const skipBg = scene.add
      .rectangle(322, 0, 80, 30, 0xf6e2e9)
      .setStrokeStyle(2, 0x2a1d17)
      .setInteractive({ useHandCursor: true });
    const skipLabel = scene.add
      .text(322, 0, 'Skip', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#2a1d17'
      })
      .setOrigin(0.5);

    okBg.on('pointerdown', () => {
      if (this.currentHintId !== null) {
        onDismiss(this.currentHintId);
      }
      this.hide();
    });

    skipBg.on('pointerdown', () => {
      onSkipAll();
      this.hide();
    });

    this.container.add([bg, this.messageText, okBg, okLabel, skipBg, skipLabel]);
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
