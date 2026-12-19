import Phaser from 'phaser';
import { SoundEffects } from '../audio/soundEffects';
import { DEFAULT_CHARACTER_ID } from '../characters/characterCatalog';
import { IndexedDbStorageAdapter } from '../platform/indexedDbStorage';
import { bindCenteredPlayfieldCamera } from '../platform/sceneCamera';
import { ProgressService } from '../progression/progressService';
import { calculateLevelJumpCost } from '../progression/rewardCalculator';
import { attachButtonFeedback } from '../ui/uiFeedback';
import { drawStarIcon } from '../ui/vectorIcons';
import { renderBathroomBackdrop } from './BathroomBackdrop';

const OUTLINE = 0x6d564c;
const LEVELS_PER_PAGE = 15;

/**
 * Level selection screen displaying a 5x3 grid of level boxes with star ratings and lock states.
 */
export class LevelsScene extends Phaser.Scene {
  private readonly progress = new ProgressService(new IndexedDbStorageAdapter());
  private readonly sfx = new SoundEffects();
  private gridContainer!: Phaser.GameObjects.Container;
  private pageLabel!: Phaser.GameObjects.Text;
  private walletText!: Phaser.GameObjects.Text;
  private feedbackText!: Phaser.GameObjects.Text;
  private pageIndex = 0;
  private isDisposed = false;

  constructor() {
    super({ key: 'LevelsScene' });
  }

  create(): void {
    bindCenteredPlayfieldCamera(this);
    this.isDisposed = false;
    this.pageIndex = 0;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.isDisposed = true;
    });

    renderBathroomBackdrop(this);
    this.buildHeader();
    this.gridContainer = this.add.container(0, 0);

    this.input.keyboard?.on('keydown-ESCAPE', () => {
      this.scene.start('MenuScene');
    });

    this.renderPage();
    void this.progress
      .load()
      .then((snap) => {
        if (this.isDisposed || !this.sys.isActive()) {
          return;
        }
        this.sfx.setMuted(snap.soundMuted);
        const highestUnlocked = Math.max(1, snap.highestUnlockedLevel, snap.lastVisitedLevel);
        this.pageIndex = Math.floor((highestUnlocked - 1) / LEVELS_PER_PAGE);
        this.renderPage();
      })
      .catch((err: unknown) => {
        console.warn('LevelsScene load failed:', err);
      });
  }

  private buildHeader(): void {
    const g = this.add.graphics();
    g.lineStyle(2.5, OUTLINE, 1);
    g.fillStyle(0xf6b2c6, 1);
    g.fillRoundedRect(30, 21, 132, 50, 25);
    g.strokeRoundedRect(30, 21, 132, 50, 25);
    g.fillStyle(0xfefaf3, 1);
    g.fillRoundedRect(500, 18, 280, 56, 28);
    g.strokeRoundedRect(500, 18, 280, 56, 28);
    g.fillRoundedRect(1070, 21, 180, 50, 25);
    g.strokeRoundedRect(1070, 21, 180, 50, 25);

    const backHit = this.add.rectangle(96, 46, 132, 50, 0x000000, 0).setInteractive({ useHandCursor: true });
    this.add
      .text(96, 46, '← Back', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '21px',
        fontStyle: 'bold',
        color: '#2a1d17'
      })
      .setOrigin(0.5);
    attachButtonFeedback(this, backHit, () => {
      this.sfx.playClick();
      this.scene.start('MenuScene');
    });

    this.add
      .text(640, 46, 'LEVELS', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#2a1d17'
      })
      .setOrigin(0.5);

    this.walletText = this.add
      .text(1160, 46, 'Coins: 0', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#2a1d17'
      })
      .setOrigin(0.5);

    this.feedbackText = this.add
      .text(640, 88, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#9c2d41'
      })
      .setOrigin(0.5);

    this.buildPagerControls();
  }

  private buildPagerControls(): void {
    const g = this.add.graphics();
    g.lineStyle(2.5, OUTLINE, 1);
    g.fillStyle(0xfefaf3, 1);
    g.fillRoundedRect(460, 646, 110, 44, 22);
    g.strokeRoundedRect(460, 646, 110, 44, 22);
    g.fillRoundedRect(710, 646, 110, 44, 22);
    g.strokeRoundedRect(710, 646, 110, 44, 22);

    const prevHit = this.add.rectangle(515, 668, 110, 44, 0x000000, 0).setInteractive({ useHandCursor: true });
    this.add.text(515, 668, '← Prev', { fontFamily: 'system-ui, sans-serif', fontSize: '18px', fontStyle: 'bold', color: '#2a1d17' }).setOrigin(0.5);
    attachButtonFeedback(this, prevHit, () => {
      if (this.pageIndex > 0) {
        this.sfx.playClick();
        this.pageIndex -= 1;
        this.renderPage();
      }
    });

    const nextHit = this.add.rectangle(765, 668, 110, 44, 0x000000, 0).setInteractive({ useHandCursor: true });
    this.add.text(765, 668, 'Next →', { fontFamily: 'system-ui, sans-serif', fontSize: '18px', fontStyle: 'bold', color: '#2a1d17' }).setOrigin(0.5);
    attachButtonFeedback(this, nextHit, () => {
      this.sfx.playClick();
      this.pageIndex += 1;
      this.renderPage();
    });

    this.pageLabel = this.add
      .text(640, 668, 'Page 1', { fontFamily: 'system-ui, sans-serif', fontSize: '19px', fontStyle: 'bold', color: '#2a1d17' })
      .setOrigin(0.5);
  }

  private renderPage(): void {
    this.gridContainer.removeAll(true);
    const snap = this.progress.getSnapshot();
    const maxUnlocked = Math.max(1, snap.highestUnlockedLevel, snap.lastVisitedLevel);
    this.walletText.setText(`Coins: ${String(snap.coinBalance)}`);
    const startLevel = this.pageIndex * LEVELS_PER_PAGE + 1;
    this.pageLabel.setText(`Levels ${String(startLevel)}–${String(startLevel + LEVELS_PER_PAGE - 1)}`);

    const cols = 5;
    const startX = 250;
    const stepX = 195;
    const startY = 186;
    const stepY = 166;

    for (let i = 0; i < LEVELS_PER_PAGE; i += 1) {
      const levelId = startLevel + i;
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = startX + col * stepX;
      const y = startY + row * stepY;
      const unlocked = levelId <= maxUnlocked;
      const isCurrent = levelId === maxUnlocked;
      const stars = this.progress.getBestStarsForLevel(levelId);
      const jumpCost = unlocked ? 0 : calculateLevelJumpCost(levelId, maxUnlocked);
      this.buildLevelBox(
        x, y, levelId, unlocked, isCurrent, stars, jumpCost, snap.coinBalance,
        snap.selectedCharacterId, snap.reducedMotion, snap.levelSeeds[String(levelId)]
      );
    }
  }

  private buildLevelBox(
    x: number,
    y: number,
    levelId: number,
    unlocked: boolean,
    isCurrent: boolean,
    stars: number,
    jumpCost: number,
    coinBalance: number,
    characterId: string,
    reducedMotion: boolean,
    seed: number | undefined
  ): void {
    const box = this.add.container(x, y);
    const g = this.add.graphics();
    const fill = isCurrent ? 0xb8cfb3 : unlocked ? 0xfefaf3 : 0xe8d7cc;
    const border = isCurrent ? 0x7ac12b : OUTLINE;

    g.fillStyle(OUTLINE, 0.16);
    g.fillRoundedRect(-76, -62, 152, 132, 22);
    g.lineStyle(isCurrent ? 4 : 2.5, border, 1);
    g.fillStyle(fill, 1);
    g.fillRoundedRect(-76, -66, 152, 132, 22);
    g.strokeRoundedRect(-76, -66, 152, 132, 22);
    g.fillStyle(0xffffff, 0.45);
    g.fillRoundedRect(-66, -60, 132, 18, 9);

    const numText = this.add
      .text(0, -18, String(levelId), {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '36px',
        fontStyle: 'bold',
        color: unlocked ? '#2a1d17' : '#8c7368'
      })
      .setOrigin(0.5);

    box.add([g, numText]);

    if (unlocked) {
      for (let s = 0; s < 3; s += 1) {
        const star = drawStarIcon(this, -32 + s * 32, 34, 11, s < stars ? 0xf9c823 : 0xc9b6ab);
        box.add(star);
      }
      const hit = this.add.rectangle(0, 0, 152, 132, 0x000000, 0).setInteractive({ useHandCursor: true });
      box.add(hit);
      attachButtonFeedback(this, box, () => {
        this.sfx.playClick();
        this.scene.start('GameScene', {
          levelId,
          characterId: characterId || DEFAULT_CHARACTER_ID,
          reducedMotion,
          ...(seed === undefined ? {} : { seed })
        });
      });
      hit.on('pointerover', () => { box.emit('pointerover'); });
      hit.on('pointerout', () => { box.emit('pointerout'); });
      hit.on('pointerdown', () => { box.emit('pointerdown'); });
      hit.on('pointerup', () => { box.emit('pointerup'); });
    } else {
      const canAfford = coinBalance >= jumpCost;
      const lockText = this.add
        .text(0, 32, `Unlock • ${String(jumpCost)}`, {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '15px',
          fontStyle: 'bold',
          color: canAfford ? '#7a5200' : '#8c7368'
        })
        .setOrigin(0.5);
      const hit = this.add.rectangle(0, 0, 152, 132, 0x000000, 0).setInteractive({ useHandCursor: true });
      box.add([lockText, hit]);
      attachButtonFeedback(this, box, () => {
        void this.handleUnlockLevel(levelId, characterId, reducedMotion, seed);
      });
      hit.on('pointerover', () => { box.emit('pointerover'); });
      hit.on('pointerout', () => { box.emit('pointerout'); });
      hit.on('pointerdown', () => { box.emit('pointerdown'); });
      hit.on('pointerup', () => { box.emit('pointerup'); });
    }

    this.gridContainer.add(box);
  }

  private async handleUnlockLevel(
    levelId: number,
    characterId: string,
    reducedMotion: boolean,
    seed: number | undefined
  ): Promise<void> {
    const res = await this.progress.unlockLevel(levelId);
    if (this.isDisposed || !this.sys.isActive()) {
      return;
    }
    if (res.ok) {
      this.sfx.playUnlockFanfare();
      this.scene.start('GameScene', {
        levelId,
        characterId: characterId || DEFAULT_CHARACTER_ID,
        reducedMotion,
        ...(seed === undefined ? {} : { seed })
      });
      return;
    }
    this.sfx.playMissBonk();
    this.feedbackText.setText(
      res.reason === 'insufficient_funds'
        ? `Need ${String(res.costCoins)} Coins to jump to Level ${String(levelId)}!`
        : `Level ${String(levelId)} is already unlocked.`
    );
    this.renderPage();
  }
}
