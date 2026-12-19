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
}

/**
 * Modal overlay for Pause and Level Completion / Miss feedback with pop-in,
 * staggered star reveal, and animated coin count-up.
 */
export class ResultAndPauseOverlay {
  private readonly scene: Phaser.Scene;
  private readonly container: Phaser.GameObjects.Container;
  private readonly card: Phaser.GameObjects.Rectangle;
  private readonly titleText: Phaser.GameObjects.Text;
  private readonly detailText: Phaser.GameObjects.Text;
  private readonly primaryBtnLabel: Phaser.GameObjects.Text;
  private readonly restartBg: Phaser.GameObjects.Rectangle;
  private readonly restartLabel: Phaser.GameObjects.Text;
  private readonly homeBg: Phaser.GameObjects.Rectangle;
  private readonly homeLabel: Phaser.GameObjects.Text;
  private readonly starIcons: Phaser.GameObjects.Graphics[] = [];
  private mode: 'hidden' | 'pause' | 'result-win' | 'result-miss' = 'hidden';
  private reducedMotion = false;

  constructor(scene: Phaser.Scene, callbacks: OverlayCallbacks) {
    this.scene = scene;
    this.container = scene.add.container(640, 360).setDepth(50).setVisible(false);

    const backdrop = scene.add.rectangle(0, 0, 1280, 720, 0x2a1d17, 0.55).setInteractive();
    this.card = scene.add.rectangle(0, 0, 540, 390, 0xfff8f2).setStrokeStyle(5, 0x2a1d17);

    this.titleText = scene.add
      .text(0, -148, 'PAUSED', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '36px',
        fontStyle: 'bold',
        color: '#2a1d17'
      })
      .setOrigin(0.5);

    for (let i = 0; i < 3; i += 1) {
      const star = drawStarIcon(scene, -44 + i * 44, -104, 15, 0xc9b6ab).setVisible(false);
      this.starIcons.push(star);
    }

    this.detailText = scene.add
      .text(0, -24, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '19px',
        align: 'center',
        lineSpacing: 6,
        color: '#4c352b',
        wordWrap: { width: 490 }
      })
      .setOrigin(0.5);

    const primaryBg = scene.add
      .rectangle(0, 74, 260, 54, 0x7ac12b)
      .setStrokeStyle(4, 0x2a1d17)
      .setInteractive({ useHandCursor: true });
    this.primaryBtnLabel = scene.add
      .text(0, 74, 'Resume', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#ffffff'
      })
      .setOrigin(0.5);

    attachButtonFeedback(
      scene,
      primaryBg,
      () => {
        if (this.mode === 'pause') {
          callbacks.onResume();
        } else if (this.mode === 'result-win') {
          callbacks.onNextLevel();
        } else {
          callbacks.onRestart();
        }
      },
      { isReducedMotion: () => this.reducedMotion }
    );

    this.restartBg = scene.add
      .rectangle(-95, 144, 160, 44, 0xf9c823)
      .setStrokeStyle(4, 0x2a1d17)
      .setInteractive({ useHandCursor: true });
    this.restartLabel = scene.add
      .text(-95, 144, 'Restart', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#2a1d17'
      })
      .setOrigin(0.5);
    attachButtonFeedback(scene, this.restartBg, callbacks.onRestart, {
      isReducedMotion: () => this.reducedMotion
    });

    this.homeBg = scene.add
      .rectangle(95, 144, 160, 44, 0xf6b2c6)
      .setStrokeStyle(4, 0x2a1d17)
      .setInteractive({ useHandCursor: true });
    this.homeLabel = scene.add
      .text(95, 144, 'Home', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#2a1d17'
      })
      .setOrigin(0.5);
    attachButtonFeedback(scene, this.homeBg, callbacks.onHome, {
      isReducedMotion: () => this.reducedMotion
    });

    this.container.add([
      backdrop,
      this.card,
      this.titleText,
      ...this.starIcons,
      this.detailText,
      primaryBg,
      this.primaryBtnLabel,
      this.restartBg,
      this.restartLabel,
      this.homeBg,
      this.homeLabel
    ]);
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
    this.restartBg.setVisible(true);
    this.restartLabel.setVisible(true);
    this.homeBg.setX(95);
    this.homeLabel.setX(95);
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
      this.restartBg.setVisible(true);
      this.restartLabel.setText('Replay').setVisible(true);
      this.homeBg.setX(95);
      this.homeLabel.setX(95);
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
      this.restartBg.setVisible(false);
      this.restartLabel.setVisible(false);
      this.homeBg.setX(0);
      this.homeLabel.setX(0);
    }
    this.revealContainer();
  }

  hide(): void {
    this.mode = 'hidden';
    this.scene.tweens.killTweensOf(this.container);
    this.container.setVisible(false);
  }

  private renderWinDetail(
    result: AttemptResult,
    attempts: number,
    reward?: RewardDisplayData
  ): void {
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
    this.detailText.setText(formatText(0));
    this.scene.tweens.add({
      targets: counter,
      val: b.totalCoins,
      duration: ANIMATION_CONFIG.coinCountUpMs,
      ease: 'Quad.easeOut',
      onUpdate: () => {
        if (this.mode === 'result-win') {
          this.detailText.setText(formatText(Math.round(counter.val)));
        }
      },
      onComplete: () => {
        if (this.mode === 'result-win') {
          this.detailText.setText(formatText(b.totalCoins));
        }
      }
    });
  }

  private setStarsVisible(visible: boolean, earned: number): void {
    this.starIcons.forEach((star, idx) => {
      star.setVisible(visible);
      if (!visible) {
        return;
      }
      const lit = idx < earned;
      paintStarGraphics(star, -44 + idx * 44, -104, 15, lit ? 0xf9c823 : 0xc9b6ab);
      if (lit && !this.reducedMotion) {
        star.setScale(0.4);
        this.scene.tweens.add({
          targets: star,
          scale: 1,
          duration: 200,
          delay: idx * ANIMATION_CONFIG.starRevealStaggerMs,
          ease: 'Back.easeOut'
        });
      } else {
        star.setScale(1);
      }
    });
  }

  private revealContainer(): void {
    this.container.setVisible(true).setScale(1).setAlpha(1);
    if (this.reducedMotion) {
      this.card.setScale(1);
      return;
    }
    this.scene.tweens.killTweensOf(this.card);
    this.card.setScale(0.94);
    this.scene.tweens.add({
      targets: this.card,
      scale: 1,
      duration: ANIMATION_CONFIG.overlayPopMs,
      ease: 'Back.easeOut'
    });
  }
}
