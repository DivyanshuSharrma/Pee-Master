import type Phaser from 'phaser';
import { GAMEPLAY_CONFIG } from '../config/gameplayConfig';
import type { StarRating } from '../core/levelTypes';
import type { AimState } from '../simulation/aimControls';
import { buildSliderCard, type SliderWidgets } from './HudSliderCard';
import { attachButtonFeedback } from './uiFeedback';
import {
  drawPauseIcon,
  drawStarIcon,
  drawTargetIcon,
  paintStarGraphics,
  paintWindArrow
} from './vectorIcons';

export interface HudCallbacks {
  readonly onAngleChange: (angleDeg: number) => void;
  readonly onPressureChange: (pressurePct: number) => void;
  readonly onShoot: () => void;
  readonly onPause: () => void;
  readonly onToggleMute: () => void;
}

/**
 * Landscape gameplay HUD matching the approved gameplay visual reference:
 * top status bar + bottom Angle / SHOOT! / Pressure thumb-zone controls.
 */
export class GameplayHud {
  private readonly scene: Phaser.Scene;
  private readonly callbacks: HudCallbacks;
  private readonly angleSlider: SliderWidgets;
  private readonly pressureSlider: SliderWidgets;
  private readonly attemptsText: Phaser.GameObjects.Text;
  private readonly muteText: Phaser.GameObjects.Text;
  private readonly windText: Phaser.GameObjects.Text;
  private readonly windBg: Phaser.GameObjects.Rectangle;
  private readonly windArrow: Phaser.GameObjects.Graphics;
  private readonly starIcons: Phaser.GameObjects.Graphics[] = [];
  private readonly shootContainer: Phaser.GameObjects.Container;
  private interactiveEnabled = true;
  private currentAim: AimState = {
    angleDeg: GAMEPLAY_CONFIG.defaultAngleDeg,
    pressurePct: GAMEPLAY_CONFIG.defaultPressurePct
  };

  constructor(scene: Phaser.Scene, levelId: number, callbacks: HudCallbacks) {
    this.scene = scene;
    this.callbacks = callbacks;

    this.buildTopBar(levelId);
    this.attemptsText = this.buildAttemptsBadge();
    this.muteText = this.buildMuteButton();
    this.windBg = this.scene.add
      .rectangle(866, 42, 168, 46, 0xb8cfb3)
      .setStrokeStyle(2.5, 0x6d564c)
      .setVisible(false);
    this.windText = this.scene.add
      .text(852, 42, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#2a1d17'
      })
      .setOrigin(0.5)
      .setVisible(false);
    this.windArrow = this.scene.add.graphics().setVisible(false);

    this.angleSlider = buildSliderCard(this.scene, {
      x: 225,
      y: 646,
      label: 'Angle',
      iconKind: 'angle',
      fillColor: 0x7ac12b,
      min: GAMEPLAY_CONFIG.angleMinDeg,
      max: GAMEPLAY_CONFIG.angleMaxDeg,
      step: GAMEPLAY_CONFIG.angleStepDeg,
      unit: '°',
      getValue: () => this.currentAim.angleDeg,
      onChange: (val) => {
        if (this.interactiveEnabled) {
          this.callbacks.onAngleChange(val);
        }
      }
    });

    this.pressureSlider = buildSliderCard(this.scene, {
      x: 1055,
      y: 646,
      label: 'Pressure',
      iconKind: 'pressure',
      fillColor: 0xf06292,
      min: GAMEPLAY_CONFIG.pressureMinPct,
      max: GAMEPLAY_CONFIG.pressureMaxPct,
      step: GAMEPLAY_CONFIG.pressureStepPct,
      unit: '%',
      getValue: () => this.currentAim.pressurePct,
      onChange: (val) => {
        if (this.interactiveEnabled) {
          this.callbacks.onPressureChange(val);
        }
      }
    });

    this.shootContainer = this.buildShootButton(640, 636);
  }

  setInteractiveEnabled(enabled: boolean): void {
    this.interactiveEnabled = enabled;
    this.shootContainer.setAlpha(enabled ? 1 : 0.65);
  }

  updateAim(aim: AimState): void {
    this.currentAim = aim;
    const angleRatio =
      (aim.angleDeg - GAMEPLAY_CONFIG.angleMinDeg) /
      (GAMEPLAY_CONFIG.angleMaxDeg - GAMEPLAY_CONFIG.angleMinDeg);
    this.angleSlider.valueText.setText(`${String(aim.angleDeg)}°`);
    this.angleSlider.fillRect.width = Math.max(12, this.angleSlider.trackWidth * angleRatio);
    this.angleSlider.thumb.x = this.angleSlider.trackLeft + this.angleSlider.trackWidth * angleRatio;

    const pressureRatio =
      (aim.pressurePct - GAMEPLAY_CONFIG.pressureMinPct) /
      (GAMEPLAY_CONFIG.pressureMaxPct - GAMEPLAY_CONFIG.pressureMinPct);
    this.pressureSlider.valueText.setText(`${String(aim.pressurePct)}%`);
    this.pressureSlider.fillRect.width = Math.max(12, this.pressureSlider.trackWidth * pressureRatio);
    this.pressureSlider.thumb.x =
      this.pressureSlider.trackLeft + this.pressureSlider.trackWidth * pressureRatio;
  }

  updateStatus(attempts: number, bestStars: StarRating, muted: boolean, windAccelX = 0): void {
    this.attemptsText.setText(`Tries: ${String(attempts)}`);
    this.muteText.setText(muted ? 'SFX: OFF' : 'SFX: ON');
    this.starIcons.forEach((star, idx) => {
      paintStarGraphics(star, 608 + idx * 32, 56, 11, idx < bestStars ? 0xf9c823 : 0xc9b6ab);
    });
    if (windAccelX !== 0) {
      this.windBg.setVisible(true);
      this.windText.setText(`Wind ${String(Math.abs(windAccelX))}`).setVisible(true);
      paintWindArrow(this.windArrow, 922, 42, windAccelX > 0 ? 1 : -1);
      this.windArrow.setVisible(true);
    } else {
      this.windBg.setVisible(false);
      this.windText.setVisible(false);
      this.windArrow.setVisible(false);
    }
  }

  private buildTopBar(levelId: number): void {
    const g = this.scene.add.graphics();
    g.lineStyle(2.5, 0x6d564c, 1);
    // Rounded Pause button
    g.fillStyle(0x7ac12b, 1);
    g.fillRoundedRect(20, 16, 56, 52, 16);
    g.strokeRoundedRect(20, 16, 56, 52, 16);
    g.fillStyle(0xffffff, 0.32);
    g.fillRoundedRect(26, 20, 44, 14, 7);
    const pauseBg = this.scene.add
      .rectangle(48, 42, 56, 52, 0x000000, 0)
      .setInteractive({ useHandCursor: true });
    drawPauseIcon(this.scene, 48, 42, 0xffffff);
    attachButtonFeedback(this.scene, pauseBg, () => {
      this.callbacks.onPause();
    });

    const miniLogo = this.scene.add.image(154, 46, 'brand-logo');
    miniLogo.setScale(0.255);

    // Rounded Level + Stars pill
    g.fillStyle(0xfff8f2, 1);
    g.fillRoundedRect(535, 13, 210, 62, 20);
    g.strokeRoundedRect(535, 13, 210, 62, 20);
    this.scene.add
      .text(640, 29, `Level ${String(levelId)}`, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#2a1d17'
      })
      .setOrigin(0.5);

    for (let i = 0; i < 3; i += 1) {
      const star = drawStarIcon(this.scene, 608 + i * 32, 56, 11, 0xc9b6ab);
      this.starIcons.push(star);
    }
  }

  private buildAttemptsBadge(): Phaser.GameObjects.Text {
    const g = this.scene.add.graphics();
    g.lineStyle(2.5, 0x6d564c, 1);
    g.fillStyle(0xfff8f2, 1);
    g.fillRoundedRect(973, 19, 130, 46, 23);
    g.strokeRoundedRect(973, 19, 130, 46, 23);
    return this.scene.add
      .text(1038, 42, 'Tries: 0', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#2a1d17'
      })
      .setOrigin(0.5);
  }

  private buildMuteButton(): Phaser.GameObjects.Text {
    const g = this.scene.add.graphics();
    g.lineStyle(2.5, 0x6d564c, 1);
    g.fillStyle(0xf6b2c6, 1);
    g.fillRoundedRect(1122, 19, 132, 46, 23);
    g.strokeRoundedRect(1122, 19, 132, 46, 23);
    const bg = this.scene.add
      .rectangle(1188, 42, 132, 46, 0x000000, 0)
      .setInteractive({ useHandCursor: true });
    const label = this.scene.add
      .text(1188, 42, 'SFX: ON', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#2a1d17'
      })
      .setOrigin(0.5);
    attachButtonFeedback(this.scene, bg, () => {
      this.callbacks.onToggleMute();
    });
    return label;
  }

  private buildShootButton(x: number, y: number): Phaser.GameObjects.Container {
    const container = this.scene.add.container(x, y);
    const outer = this.scene.add
      .circle(0, 0, 74, 0xffffff)
      .setStrokeStyle(3, 0x6d564c)
      .setInteractive({ useHandCursor: true });
    const inner = this.scene.add.circle(0, 0, 64, 0x7ac12b).setStrokeStyle(2.5, 0x6d564c);
    const gloss = this.scene.add.ellipse(0, -34, 86, 28, 0xffffff, 0.25);
    const label = this.scene.add
      .text(0, 14, 'SHOOT!', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#5c463c',
        strokeThickness: 4
      })
      .setOrigin(0.5);
    const icon = drawTargetIcon(this.scene, 0, -24, 0xffffff);

    attachButtonFeedback(
      this.scene,
      outer,
      () => {
        this.callbacks.onShoot();
      },
      { isEnabled: () => this.interactiveEnabled }
    );

    container.add([outer, inner, gloss, icon, label]);
    return container;
  }
}
