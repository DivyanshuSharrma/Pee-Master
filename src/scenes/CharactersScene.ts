import Phaser from 'phaser';
import { SoundEffects } from '../audio/soundEffects';
import { CHARACTER_CATALOG } from '../characters/characterCatalog';
import { preloadCharacterSprites } from '../characters/characterSprites';
import { IndexedDbStorageAdapter } from '../platform/indexedDbStorage';
import { bindCenteredPlayfieldCamera } from '../platform/sceneCamera';
import { ProgressService } from '../progression/progressService';
import { createCharacterCard, type CharacterCardWidgets } from '../ui/CharacterCard';
import { attachButtonFeedback } from '../ui/uiFeedback';
import { renderBathroomBackdrop } from './BathroomBackdrop';
import { ParticlePool } from './ParticlePool';

export class CharactersScene extends Phaser.Scene {
  private readonly progress = new ProgressService(new IndexedDbStorageAdapter());
  private readonly sfx = new SoundEffects();
  private walletText!: Phaser.GameObjects.Text;
  private feedbackText!: Phaser.GameObjects.Text;
  private particles!: ParticlePool;
  private cards: ReadonlyArray<{ id: string; widget: CharacterCardWidgets }> = [];
  private isDisposed = false;
  private isLoaded = false;

  constructor() {
    super({ key: 'CharactersScene' });
  }

  preload(): void {
    preloadCharacterSprites(this);
  }

  create(): void {
    bindCenteredPlayfieldCamera(this);
    this.isDisposed = false;
    this.isLoaded = false;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.isDisposed = true;
    });
    renderBathroomBackdrop(this);
    this.particles = new ParticlePool(this);

    const headerG = this.add.graphics();
    headerG.lineStyle(2.5, 0x6d564c, 1);
    headerG.fillStyle(0xf6b2c6, 1);
    headerG.fillRoundedRect(30, 21, 132, 50, 25);
    headerG.strokeRoundedRect(30, 21, 132, 50, 25);
    headerG.fillStyle(0xfefaf3, 1);
    headerG.fillRoundedRect(500, 18, 280, 56, 28);
    headerG.strokeRoundedRect(500, 18, 280, 56, 28);
    headerG.fillStyle(0xf9c823, 1);
    headerG.fillRoundedRect(1052, 21, 200, 50, 25);
    headerG.strokeRoundedRect(1052, 21, 200, 50, 25);

    const backBg = this.add
      .rectangle(96, 46, 132, 50, 0x000000, 0)
      .setInteractive({ useHandCursor: true });
    this.add
      .text(96, 46, '← Back', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '21px',
        fontStyle: 'bold',
        color: '#2a1d17'
      })
      .setOrigin(0.5);
    attachButtonFeedback(this, backBg, () => {
      this.sfx.playClick();
      this.scene.start('MenuScene');
    });

    this.add
      .text(640, 46, 'CHARACTERS', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#2a1d17'
      })
      .setOrigin(0.5);

    this.walletText = this.add
      .text(1152, 46, 'Coins: 0', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '21px',
        fontStyle: 'bold',
        color: '#2a1d17'
      })
      .setOrigin(0.5);

    this.feedbackText = this.add
      .text(640, 108, 'Pick a character or unlock new styles with Coins!', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '19px',
        fontStyle: 'bold',
        color: '#4c352b'
      })
      .setOrigin(0.5);

    const startX = 148;
    const stepX = 246;
    this.cards = CHARACTER_CATALOG.map((char, index) => ({
      id: char.id,
      widget: createCharacterCard(this, startX + index * stepX, 390, char, (id) => {
        void this.handleCardAction(id).catch((err: unknown) => {
          console.warn('Character card action failed:', err);
        });
      })
    }));

    this.input.keyboard?.on('keydown-ESCAPE', () => {
      this.scene.start('MenuScene');
    });

    this.refreshUi();
    void this.progress
      .load()
      .then(() => {
        this.isLoaded = true;
        if (this.isDisposed || !this.sys.isActive()) {
          return;
        }
        this.sfx.setMuted(this.progress.getSnapshot().soundMuted);
        this.particles.setReducedMotion(this.progress.getSnapshot().reducedMotion);
        this.refreshUi();
      })
      .catch((err: unknown) => {
        this.isLoaded = true;
        console.warn('CharactersScene load failed:', err);
      });
  }

  private async handleCardAction(characterId: string): Promise<void> {
    if (!this.isLoaded) {
      return;
    }
    const snap = this.progress.getSnapshot();
    if (snap.unlockedCharacterIds.includes(characterId)) {
      if (snap.selectedCharacterId === characterId) {
        return;
      }
      const res = await this.progress.selectCharacter(characterId);
      if (this.isDisposed || !this.sys.isActive()) {
        return;
      }
      if (res.ok) {
        this.sfx.playClick();
        this.feedbackText.setText('Character selected!');
      }
      this.refreshUi();
      return;
    }

    const purchase = await this.progress.purchaseCharacter(characterId);
    if (this.isDisposed || !this.sys.isActive()) {
      return;
    }
    if (purchase.ok) {
      this.sfx.playUnlockFanfare();
      this.particles.emitVictoryConfetti({ x: 640, y: 320 });
      this.particles.emitCoinBurst({ x: 640, y: 320 }, 12);
      this.feedbackText.setText(`Unlocked! (-${String(purchase.costCoins)} Coins)`);
    } else if (purchase.reason === 'insufficient_funds') {
      this.sfx.playMissBonk();
      const needed = purchase.costCoins - purchase.remainingCoins;
      this.feedbackText.setText(`Need ${String(needed)} more Coins to unlock!`);
    }
    this.refreshUi();
  }

  private refreshUi(): void {
    const snap = this.progress.getSnapshot();
    this.walletText.setText(`Coins: ${String(snap.coinBalance)}`);
    for (const entry of this.cards) {
      entry.widget.updateState(
        snap.unlockedCharacterIds.includes(entry.id),
        snap.selectedCharacterId === entry.id,
        snap.coinBalance
      );
    }

    window.__PEE_MASTER_GAME__ = {
      scene: 'characters',
      flowState: 'characters',
      levelId: snap.lastVisitedLevel,
      levelSeed: snap.levelSeeds[String(snap.lastVisitedLevel)] ?? null,
      angleDeg: 45,
      pressurePct: 70,
      attempts: 0,
      bestStars: this.progress.getBestStarsForLevel(snap.lastVisitedLevel),
      lastHit: null,
      soundMuted: snap.soundMuted,
      coinBalance: snap.coinBalance,
      selectedCharacterId: snap.selectedCharacterId,
      unlockedCharacterIds: snap.unlockedCharacterIds,
      lastEarnedCoins: 0
    };
  }
}
