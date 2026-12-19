import Phaser from 'phaser';
import { DEFAULT_CHARACTER_ID } from '../characters/characterCatalog';
import { preloadCharacterSprites } from '../characters/characterSprites';
import { GAMEPLAY_CONFIG } from '../config/gameplayConfig';
import { LEVEL_1 } from '../levels/level1';
import { IndexedDbStorageAdapter } from '../platform/indexedDbStorage';
import { ProgressService } from '../progression/progressService';
import { renderBathroomBackdrop } from './BathroomBackdrop';
import { buildCartoonCharacter } from './CharacterAndToilet';
import { CharacterRig } from './CharacterRig';
import { attachButtonFeedback } from '../ui/uiFeedback';
import { drawPlayIcon } from '../ui/vectorIcons';

declare global {
  interface Window {
    __PEE_MASTER_PHASE0__?: {
      ready: boolean;
      bootDurationMs: number;
      phaserVersion: string;
    };
    __PEE_MASTER_GAME__?: {
      scene: 'menu' | 'game' | 'characters';
      flowState: string;
      levelId: number;
      levelSeed: number | null;
      angleDeg: number;
      pressurePct: number;
      attempts: number;
      bestStars: number;
      lastHit: boolean | null;
      soundMuted: boolean;
      reducedMotion?: boolean;
      coinBalance: number;
      selectedCharacterId: string;
      unlockedCharacterIds: readonly string[];
      lastEarnedCoins: number;
    };
  }
}

export class MenuScene extends Phaser.Scene {
  private progressService: ProgressService | null = null;
  private characterRig: CharacterRig | null = null;

  constructor() {
    super({ key: 'MenuScene' });
  }

  preload(): void {
    if (!this.textures.exists('brand-logo')) {
      this.load.image('brand-logo', '/assets/branding/logo.png');
    }
    preloadCharacterSprites(this);
  }

  create(): void {
    renderBathroomBackdrop(this);
    let characterSprite = buildCartoonCharacter(
      this,
      LEVEL_1.spawnOrigin.x - 68,
      LEVEL_1.floorY,
      DEFAULT_CHARACTER_ID
    );
    this.characterRig = new CharacterRig(this, characterSprite, DEFAULT_CHARACTER_ID, false);

    // Logo & primary Play CTA on right half (matching home-reference.jpg layout)
    const logo = this.add.image(870, 200, 'brand-logo');
    logo.setScale(0.9);

    const playBg = this.add
      .rectangle(870, 392, 320, 78, 0x7ac12b)
      .setStrokeStyle(5, 0x2a1d17)
      .setInteractive({ useHandCursor: true });
    drawPlayIcon(this, 804, 392, 18, 0xffffff);
    this.add
      .text(892, 392, 'Play', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#2a1d17',
        strokeThickness: 5
      })
      .setOrigin(0.5);

    const charsBg = this.add
      .rectangle(870, 486, 280, 54, 0xf6b2c6)
      .setStrokeStyle(4, 0x2a1d17)
      .setInteractive({ useHandCursor: true });
    this.add
      .text(870, 486, 'Characters', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '23px',
        fontStyle: 'bold',
        color: '#2a1d17'
      })
      .setOrigin(0.5);

    const statusPill = this.add.rectangle(196, 44, 330, 52, 0xfff8f2).setStrokeStyle(4, 0x2a1d17);
    statusPill.setDepth(5);
    const statusText = this.add
      .text(196, 44, 'Level 1 • Stars: 0/3', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '21px',
        fontStyle: 'bold',
        color: '#2a1d17'
      })
      .setOrigin(0.5)
      .setDepth(6);

    this.add.rectangle(1152, 44, 196, 52, 0xf9c823).setStrokeStyle(4, 0x2a1d17).setDepth(5);
    const walletText = this.add
      .text(1152, 44, 'Coins: 0', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '21px',
        fontStyle: 'bold',
        color: '#2a1d17'
      })
      .setOrigin(0.5)
      .setDepth(6);

    const muteBg = this.add
      .rectangle(748, 558, 210, 48, 0xb8cfb3)
      .setStrokeStyle(4, 0x2a1d17)
      .setInteractive({ useHandCursor: true });
    const muteLabel = this.add
      .text(748, 558, 'Sound: ON', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#2a1d17'
      })
      .setOrigin(0.5);

    const motionBg = this.add
      .rectangle(992, 558, 224, 48, 0xfefaf3)
      .setStrokeStyle(4, 0x2a1d17)
      .setInteractive({ useHandCursor: true });
    const motionLabel = this.add
      .text(992, 558, 'Motion: ON', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#2a1d17'
      })
      .setOrigin(0.5);

    let isDisposed = false;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      isDisposed = true;
    });

    let activeLevelId = 1;
    let activeLevelSeed: number | undefined;
    let activeCharacterId = DEFAULT_CHARACTER_ID;
    let activeReducedMotion = false;
    this.progressService = new ProgressService(new IndexedDbStorageAdapter());
    void this.progressService
      .load()
      .then((snapshot) => {
        if (isDisposed || !this.sys.isActive()) {
          return;
        }
        activeLevelId = snapshot.lastVisitedLevel;
        activeLevelSeed = snapshot.levelSeeds[String(activeLevelId)];
        activeCharacterId = snapshot.selectedCharacterId;
        activeReducedMotion = snapshot.reducedMotion;
        characterSprite.destroy();
        characterSprite = buildCartoonCharacter(
          this,
          LEVEL_1.spawnOrigin.x - 68,
          LEVEL_1.floorY,
          activeCharacterId
        );
        this.characterRig = new CharacterRig(this, characterSprite, activeCharacterId, activeReducedMotion);
        const levelStars = this.progressService?.getBestStarsForLevel(activeLevelId) ?? snapshot.bestStarsLevel1;
        statusText.setText(`Level ${String(activeLevelId)} • Stars: ${String(levelStars)}/3`);
        walletText.setText(`Coins: ${String(snapshot.coinBalance)}`);
        muteLabel.setText(snapshot.soundMuted ? 'Sound: OFF' : 'Sound: ON');
        motionLabel.setText(snapshot.reducedMotion ? 'Motion: REDUCED' : 'Motion: ON');
        this.publishState(activeLevelId, levelStars, snapshot.soundMuted);
      })
      .catch((err: unknown) => {
        console.warn('Failed to load saved progress:', err);
      });

    attachButtonFeedback(this, playBg, () => {
      this.scene.start('GameScene', {
        levelId: activeLevelId,
        characterId: activeCharacterId,
        reducedMotion: activeReducedMotion,
        ...(activeLevelSeed === undefined ? {} : { seed: activeLevelSeed })
      });
    }, { isReducedMotion: () => activeReducedMotion });

    attachButtonFeedback(this, charsBg, () => {
      this.scene.start('CharactersScene');
    }, { isReducedMotion: () => activeReducedMotion });

    muteBg.on('pointerdown', () => {
      if (this.progressService === null) {
        return;
      }
      const nextMuted = !this.progressService.getSnapshot().soundMuted;
      void this.progressService
        .setSoundMuted(nextMuted)
        .then((snap) => {
          if (isDisposed || !this.sys.isActive()) {
            return;
          }
          muteLabel.setText(snap.soundMuted ? 'Sound: OFF' : 'Sound: ON');
          const stars = this.progressService?.getBestStarsForLevel(activeLevelId) ?? snap.bestStarsLevel1;
          this.publishState(activeLevelId, stars, snap.soundMuted);
        })
        .catch((err: unknown) => {
          console.warn('Failed to persist mute preference:', err);
        });
    });

    motionBg.on('pointerdown', () => {
      if (this.progressService === null) {
        return;
      }
      const nextReduced = !this.progressService.getSnapshot().reducedMotion;
      void this.progressService
        .setReducedMotion(nextReduced)
        .then((snap) => {
          if (isDisposed || !this.sys.isActive()) {
            return;
          }
          activeReducedMotion = snap.reducedMotion;
          this.characterRig?.setReducedMotion(snap.reducedMotion);
          motionLabel.setText(snap.reducedMotion ? 'Motion: REDUCED' : 'Motion: ON');
          const stars = this.progressService?.getBestStarsForLevel(activeLevelId) ?? snap.bestStarsLevel1;
          this.publishState(activeLevelId, stars, snap.soundMuted);
        })
        .catch((err: unknown) => {
          console.warn('Failed to persist reduced motion preference:', err);
        });
    });

    this.input.keyboard?.on('keydown-ENTER', () => {
      this.scene.start('GameScene', {
        levelId: activeLevelId,
        characterId: activeCharacterId,
        reducedMotion: activeReducedMotion,
        ...(activeLevelSeed === undefined ? {} : { seed: activeLevelSeed })
      });
    });

    window.__PEE_MASTER_PHASE0__ = {
      ready: true,
      bootDurationMs: 0,
      phaserVersion: Phaser.VERSION
    };
    this.publishState(1, 0, false);
  }

  override update(_time: number, deltaMs: number): void {
    this.characterRig?.update(deltaMs);
  }

  private publishState(levelId: number, bestStars: number, soundMuted: boolean): void {
    const snap = this.progressService?.getSnapshot();
    window.__PEE_MASTER_GAME__ = {
      scene: 'menu',
      flowState: 'menu',
      levelId,
      levelSeed: null,
      angleDeg: GAMEPLAY_CONFIG.defaultAngleDeg,
      pressurePct: GAMEPLAY_CONFIG.defaultPressurePct,
      attempts: 0,
      bestStars,
      lastHit: null,
      soundMuted,
      reducedMotion: snap?.reducedMotion ?? false,
      coinBalance: snap?.coinBalance ?? 0,
      selectedCharacterId: snap?.selectedCharacterId ?? DEFAULT_CHARACTER_ID,
      unlockedCharacterIds: snap?.unlockedCharacterIds ?? [DEFAULT_CHARACTER_ID],
      lastEarnedCoins: 0
    };
  }
}
