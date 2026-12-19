import Phaser from 'phaser';
import { DEFAULT_CHARACTER_ID } from '../characters/characterCatalog';
import { preloadCharacterSprites } from '../characters/characterSprites';
import { GAMEPLAY_CONFIG } from '../config/gameplayConfig';
import { LEVEL_1 } from '../levels/level1';
import { IndexedDbStorageAdapter } from '../platform/indexedDbStorage';
import { bindCenteredPlayfieldCamera } from '../platform/sceneCamera';
import { ProgressService } from '../progression/progressService';
import { renderBathroomBackdrop } from './BathroomBackdrop';
import { buildCartoonCharacter } from './CharacterAndToilet';
import { CharacterRig } from './CharacterRig';
import { createMenuPillButton, renderMenuBathroomExtras, renderMenuTopPills } from './MenuDecorations';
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
    bindCenteredPlayfieldCamera(this);
    renderBathroomBackdrop(this);
    renderMenuBathroomExtras(this);

    const charX = 250;
    const charY = LEVEL_1.floorY - 8;
    let characterSprite = buildCartoonCharacter(this, charX, charY, DEFAULT_CHARACTER_ID).setDepth(6);
    this.characterRig = new CharacterRig(this, characterSprite, DEFAULT_CHARACTER_ID, false);

    // Logo & glossy pill CTAs on right half (matching home-reference.jpg)
    const logo = this.add.image(870, 198, 'brand-logo').setDepth(10);
    logo.setScale(0.92);

    let isDisposed = false;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      isDisposed = true;
    });

    let activeLevelId = 1;
    let activeLevelSeed: number | undefined;
    let activeCharacterId = DEFAULT_CHARACTER_ID;
    let activeReducedMotion = false;

    const startPlay = (): void => {
      this.scene.start('GameScene', {
        levelId: activeLevelId,
        characterId: activeCharacterId,
        reducedMotion: activeReducedMotion,
        ...(activeLevelSeed === undefined ? {} : { seed: activeLevelSeed })
      });
    };

    createMenuPillButton(this, {
      x: 870,
      y: 392,
      width: 324,
      height: 76,
      fillColor: 0x7ac12b,
      highlightColor: 0xffffff,
      label: '   Play',
      fontSize: '34px',
      textColor: '#ffffff',
      strokeColor: '#5c463c',
      onClick: startPlay,
      isReducedMotion: () => activeReducedMotion
    });
    drawPlayIcon(this, 808, 392, 18, 0xffffff).setDepth(11);

    createMenuPillButton(this, {
      x: 870,
      y: 486,
      width: 284,
      height: 54,
      fillColor: 0xf6b2c6,
      highlightColor: 0xffffff,
      label: 'Characters',
      fontSize: '23px',
      textColor: '#2a1d17',
      onClick: () => {
        this.scene.start('CharactersScene');
      },
      isReducedMotion: () => activeReducedMotion
    });

    createMenuPillButton(this, {
      x: 870,
      y: 622,
      width: 284,
      height: 50,
      fillColor: 0xfefaf3,
      highlightColor: 0xffffff,
      label: 'Levels',
      fontSize: '22px',
      textColor: '#2a1d17',
      onClick: () => {
        this.scene.start('LevelsScene');
      },
      isReducedMotion: () => activeReducedMotion
    });

    const { statusText, progressFill, walletText } = renderMenuTopPills(this);

    const muteBtn = createMenuPillButton(this, {
      x: 748,
      y: 558,
      width: 210,
      height: 48,
      fillColor: 0xb8cfb3,
      highlightColor: 0xffffff,
      label: 'Sound: ON',
      fontSize: '18px',
      textColor: '#2a1d17',
      onClick: () => {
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
            muteBtn.labelText.setText(snap.soundMuted ? 'Sound: OFF' : 'Sound: ON');
            const stars = this.progressService?.getBestStarsForLevel(activeLevelId) ?? snap.bestStarsLevel1;
            this.publishState(activeLevelId, stars, snap.soundMuted);
          })
          .catch((err: unknown) => {
            console.warn('Failed to persist mute preference:', err);
          });
      },
      isReducedMotion: () => activeReducedMotion
    });

    const motionBtn = createMenuPillButton(this, {
      x: 992,
      y: 558,
      width: 224,
      height: 48,
      fillColor: 0xfefaf3,
      highlightColor: 0xffffff,
      label: 'Motion: ON',
      fontSize: '18px',
      textColor: '#2a1d17',
      onClick: () => {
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
            motionBtn.labelText.setText(snap.reducedMotion ? 'Motion: REDUCED' : 'Motion: ON');
            const stars = this.progressService?.getBestStarsForLevel(activeLevelId) ?? snap.bestStarsLevel1;
            this.publishState(activeLevelId, stars, snap.soundMuted);
          })
          .catch((err: unknown) => {
            console.warn('Failed to persist reduced motion preference:', err);
          });
      },
      isReducedMotion: () => activeReducedMotion
    });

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
        characterSprite = buildCartoonCharacter(this, charX, charY, activeCharacterId).setDepth(6);
        this.characterRig = new CharacterRig(this, characterSprite, activeCharacterId, activeReducedMotion);
        const levelStars = this.progressService?.getBestStarsForLevel(activeLevelId) ?? snapshot.bestStarsLevel1;
        statusText.setText(`Level ${String(activeLevelId)} • Stars: ${String(levelStars)}/3`);
        progressFill.width = Math.max(24, (levelStars / 3) * 182);
        walletText.setText(`${String(snapshot.coinBalance)} Coins`);
        muteBtn.labelText.setText(snapshot.soundMuted ? 'Sound: OFF' : 'Sound: ON');
        motionBtn.labelText.setText(snapshot.reducedMotion ? 'Motion: REDUCED' : 'Motion: ON');
        this.publishState(activeLevelId, levelStars, snapshot.soundMuted);
      })
      .catch((err: unknown) => {
        console.warn('Failed to load saved progress:', err);
      });

    this.input.keyboard?.on('keydown-ENTER', startPlay);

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
