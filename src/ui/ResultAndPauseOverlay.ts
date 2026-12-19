import type Phaser from 'phaser';
import { ANIMATION_CONFIG } from '../config/animationConfig';
import type { AttemptResult } from '../core/levelTypes';
import type { RewardBreakdown } from '../progression/rewardCalculator';
import { attachButtonFeedback } from './uiFeedback';
import { drawStarIcon, paintStarGraphics } from './vectorIcons';

export interface RewardDisplayData {
  readonly breakdown: RewardBreakdown;
  readonly walletBalance: number;
}

export interface OverlayCallbacks {
  readonly onResume: () => void;
  readonly onRestart: () => void;
  readonly onNextLevel: () => void;
  readonly onHome: () => void;
  readonly onCoinTick?: (() => void) | undefined;
}

const OUTLINE = 0x6d564c;

/**
 * Glossy rounded cartoon modal overlay for Pause and Level Completion / Miss feedback.
 */
export class ResultAndPauseOverlay {
  private readonly scene: Phaser.Scene;
  private readonly onCoinTick: (() => void) | undefined;
  private readonly container: Phaser.GameObjects.Container;
  private readonly cardGroup: Phaser.GameObjects.Container;
  private readonly titleText: Phaser.GameObjects.Text;
  private readonly detailText: Phaser.GameObjects.Text;
  private readonly primaryBtnLabel: Phaser.GameObjects.Text;
  private readonly restartGroup: Phaser.GameObjects.Container;
  private readonly restartLabel: Phaser.GameObjects.Text;
  private readonly homeGroup: Phaser.GameObjects.Container;
  private readonly starIcons: Phaser.GameObjects.Graphics[] = [];
  private mode: 'hidden' | 'pause' | 'result-win' | 'result-miss' = 'hidden';
  private reducedMotion = false;

  constructor(scene: Phaser.Scene, callbacks: OverlayCallbacks) {
    this.scene = scene;
    this.onCoinTick = callbacks.onCoinTick;
    this.container = scene.add.container(640, 360).setDepth(50).setVisible(false);
    const backdrop = scene.add.rectangle(0, 0, 2400, 1200, OUTLINE, 0.55).setInteractive();

    this.cardGroup = scene.add.container(0, 0);
    const cardG = scene.add.graphics();
    cardG.fillStyle(OUTLINE, 0.25);
    cardG.fillRoundedRect(-270, -189, 540, 390, 28);
    cardG.lineStyle(3, OUTLINE, 1);
    cardG.fillStyle(0xfff8f2, 1);
    cardG.fillRoundedRect(-270, -195, 540, 390, 28);
    cardG.strokeRoundedRect(-270, -195, 540, 390, 28);
    // Soft pink header strip + glossy highlight
    cardG.fillStyle(0xf6e2e9, 1);
    cardG.fillRoundedRect(-256, -183, 512, 64, 20);
    cardG.fillStyle(0xffffff, 0.55);
    cardG.fillRoundedRect(-248, -179, 496, 18, 9);

    this.titleText = scene.add
      .text(0, -150, 'PAUSED', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#2a1d17'
      })
      .setOrigin(0.5);

    for (let i = 0; i < 3; i += 1) {
      const star = drawStarIcon(scene, -44 + i * 44, -98, 15, 0xc9b6ab).setVisible(false);
      this.starIcons.push(star);
    }

    this.detailText = scene.add
      .text(0, -20, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '19px',
        align: 'center',
        lineSpacing: 6,
        color: '#4c352b',
        wordWrap: { width: 486 }
      })
      .setOrigin(0.5);

    const primaryBtn = this.buildPillButton(0, 74, 260, 54, 0x7ac12b, 'Resume', '24px', '#ffffff', () => {
      if (this.mode === 'pause') {
        callbacks.onResume();
      } else if (this.mode === 'result-win') {
        callbacks.onNextLevel();
      } else {
        callbacks.onRestart();
      }
    });
    this.primaryBtnLabel = primaryBtn.label;

    const restartBtn = this.buildPillButton(-95, 144, 160, 44, 0xf9c823, 'Restart', '20px', '#2a1d17', callbacks.onRestart);
    this.restartGroup = restartBtn.group;
    this.restartLabel = restartBtn.label;

    const homeBtn = this.buildPillButton(95, 144, 160, 44, 0xf6b2c6, 'Home', '20px', '#2a1d17', callbacks.onHome);
    this.homeGroup = homeBtn.group;

    this.cardGroup.add([cardG, this.titleText, ...this.starIcons, this.detailText]);
    this.container.add([backdrop, this.cardGroup, primaryBtn.group, this.restartGroup, this.homeGroup]);
  }

  setReducedMotion(enabled: boolean): void {
    this.reducedMotion = enabled;
  }

  showPause(): void {
    this.mode = 'pause';
    this.titleText.setText('PAUSED');
    this.setStarsVisible(false, 0);
    this.detailText.setText('Simulation frozen. Resume or restart anytime.');
    this.primaryBtnLabel.setText('Resume');
    this.restartGroup.setVisible(true);
    this.homeGroup.setX(95);
    this.revealContainer();
  }

  showResult(
    result: AttemptResult,
    attempts: number,
    targetRightX: number,
    reward?: RewardDisplayData
  ): void {
    if (result.hit) {
      this.mode = 'result-win';
      this.titleText.setText('BULLSEYE!');
      this.setStarsVisible(true, result.starsEarned);
      this.primaryBtnLabel.setText('Next Level');
      this.restartLabel.setText('Replay');
      this.restartGroup.setVisible(true);
      this.homeGroup.setX(95);
      this.renderWinDetail(result, attempts, reward);
    } else {
      this.mode = 'result-miss';
      this.setStarsVisible(false, 0);
      const hint =
        result.impactPoint.x > targetRightX
          ? 'Overshot! Try lowering Pressure.'
          : 'Came up short! Raise Pressure or adjust Angle.';
      this.titleText.setText('SPLASH MISS!');
      this.detailText.setText(hint);
      this.primaryBtnLabel.setText('Try Again');
      this.restartGroup.setVisible(false);
      this.homeGroup.setX(0);
    }
    this.revealContainer();
  }

  hide(): void {
    this.mode = 'hidden';
    this.scene.tweens.killTweensOf(this.cardGroup);
    this.container.setVisible(false);
  }

  private buildPillButton(
    x: number,
    y: number,
    width: number,
    height: number,
    fillColor: number,
    text: string,
    fontSize: string,
    textColor: string,
    onClick: () => void
  ): { group: Phaser.GameObjects.Container; label: Phaser.GameObjects.Text } {
    const group = this.scene.add.container(x, y);
    const gfx = this.scene.add.graphics();
    const r = Math.floor(height / 2);
    gfx.fillStyle(OUTLINE, 0.2);
    gfx.fillRoundedRect(-width / 2, -height / 2 + 3, width, height, r);
    gfx.lineStyle(2.5, OUTLINE, 1);
    gfx.fillStyle(fillColor, 1);
    gfx.fillRoundedRect(-width / 2, -height / 2, width, height, r);
    gfx.strokeRoundedRect(-width / 2, -height / 2, width, height, r);
    gfx.fillStyle(0xffffff, 0.35);
    gfx.fillRoundedRect(-width / 2 + 8, -height / 2 + 4, width - 16, Math.max(8, height * 0.34), r / 2);

    const label = this.scene.add
      .text(0, 0, text, {
        fontFamily: 'system-ui, sans-serif',
        fontSize,
        fontStyle: 'bold',
        color: textColor
      })
      .setOrigin(0.5);

    const hit = this.scene.add
      .rectangle(0, 0, width, height, 0x000000, 0)
      .setInteractive({ useHandCursor: true });

    attachButtonFeedback(this.scene, group, onClick, { isReducedMotion: () => this.reducedMotion });
    hit.on('pointerover', () => { group.emit('pointerover'); });
    hit.on('pointerout', () => { group.emit('pointerout'); });
    hit.on('pointerdown', () => { group.emit('pointerdown'); });
    hit.on('pointerup', () => { group.emit('pointerup'); });

    group.add([gfx, label, hit]);
    return { group, label };
  }

  private renderWinDetail(result: AttemptResult, attempts: number, reward?: RewardDisplayData): void {
    const header = `Stars: ${String(result.starsEarned)}/3  •  Accuracy: ${String(result.accuracyPct)}%  •  Tries: ${String(attempts)}`;
    if (reward === undefined) {
      this.detailText.setText(header);
      return;
    }
    const b = reward.breakdown;
    const formatText = (shownCoins: number): string => {
      const lines = [header];
      if (b.alreadyClaimed) {
        lines.push('Level Reward Already Claimed (+0 Coins)');
      } else {
        lines.push(
          `Base +${String(b.baseCoins)}  •  Acc +${String(b.accuracyBonus)}  •  Stars +${String(b.starBonus)}  •  Tries +${String(b.attemptBonus)}`
        );
        lines.push(`Earned: +${String(shownCoins)} Coins`);
      }
      lines.push(`Wallet: ${String(reward.walletBalance)} Coins`);
      return lines.join('\n');
    };

    if (this.reducedMotion || b.alreadyClaimed || b.totalCoins <= 0) {
      this.detailText.setText(formatText(b.totalCoins));
      return;
    }
    const counter = { val: 0 };
    let lastTicked = 0;
    this.detailText.setText(formatText(0));
    this.scene.tweens.add({
      targets: counter,
      val: b.totalCoins,
      duration: ANIMATION_CONFIG.coinCountUpMs,
      ease: 'Quad.easeOut',
      onUpdate: () => {
        if (this.mode === 'result-win') {
          const rounded = Math.round(counter.val);
          this.detailText.setText(formatText(rounded));
          if (rounded > lastTicked) {
            lastTicked = rounded;
            this.onCoinTick?.();
          }
        }
      },
      onComplete: () => {
        if (this.mode === 'result-win') { this.detailText.setText(formatText(b.totalCoins)); }
      }
    });
  }

  private setStarsVisible(visible: boolean, earned: number): void {
    this.starIcons.forEach((star, idx) => {
      star.setVisible(visible);
      if (!visible) { return; }
      const lit = idx < earned;
      paintStarGraphics(star, -44 + idx * 44, -98, 15, lit ? 0xf9c823 : 0xc9b6ab);
      if (lit && !this.reducedMotion) {
        star.setScale(0.4);
        this.scene.tweens.add({
          targets: star,
          scale: 1,
          duration: 200,
          delay: idx * ANIMATION_CONFIG.starRevealStaggerMs,
          ease: 'Back.easeOut'
        });
      } else { star.setScale(1); }
    });
  }

  private revealContainer(): void {
    this.container.setVisible(true).setScale(1).setAlpha(1);
    if (this.reducedMotion) {
      this.cardGroup.setScale(1);
      return;
    }
    this.scene.tweens.killTweensOf(this.cardGroup);
    this.cardGroup.setScale(0.94);
    this.scene.tweens.add({
      targets: this.cardGroup,
      scale: 1,
      duration: ANIMATION_CONFIG.overlayPopMs,
      ease: 'Back.easeOut'
    });
  }
}
