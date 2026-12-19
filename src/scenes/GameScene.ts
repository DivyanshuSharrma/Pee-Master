import Phaser from 'phaser';
import { SoundEffects } from '../audio/soundEffects';
import { ANIMATION_CONFIG } from '../config/animationConfig';
import { DEFAULT_CHARACTER_ID } from '../characters/characterCatalog';
import { preloadCharacterSprites } from '../characters/characterSprites';
import type { GameFlowState, LevelDefinition, StarRating, Vec2 } from '../core/levelTypes';
import { defaultLevelGenerator } from '../levels/levelGenerator';
import { IndexedDbStorageAdapter } from '../platform/indexedDbStorage';
import { bindCenteredPlayfieldCamera } from '../platform/sceneCamera';
import { ProgressService } from '../progression/progressService';
import { createDefaultAimState, nudgeAimAngle, nudgeAimPressure, setAimAngle, setAimPressure, type AimState } from '../simulation/aimControls';
import { createProjectileState, evaluateAttemptOutcome, simulateTrajectoryPreview, type ProjectileState } from '../simulation/physicsSim';
import { GameplayHud } from '../ui/GameplayHud';
import { OnboardingToast } from '../ui/OnboardingToast';
import { ALL_ONBOARDING_HINT_IDS, selectContextualHint } from '../ui/onboardingHints';
import { ResultAndPauseOverlay } from '../ui/ResultAndPauseOverlay';
import { renderBathroomBackdrop } from './BathroomBackdrop';
import { CameraFeel } from './CameraFeel';
import { createPlayfieldActors, type PlayfieldActors } from './CharacterAndToilet';
import { stepActiveFlight } from './flightStepper';
import { bindGameInputAndLifecycle, computeDragAim } from './gameInput';
import { publishGameWindowState, startNextLevelScene, submitWinReward } from './gameStateBridge';
import { SlapstickEffects } from './SlapstickEffects';
import { StreamRenderer } from './StreamRenderer';

export class GameScene extends Phaser.Scene {
  private currentLevel: LevelDefinition = defaultLevelGenerator.getLevel(1).level;
  private aimState: AimState = createDefaultAimState();
  private flowState: GameFlowState = 'aiming';
  private attempts = 0;
  private bestStars: StarRating = 0;
  private lastHit: boolean | null = null;
  private lastEarnedCoins = 0;
  private selectedCharacterId = DEFAULT_CHARACTER_ID;
  private reducedMotion = false;
  private accumulatorSec = 0;
  private anticipationRemainingMs = 0;
  private activeProjectile: ProjectileState | null = null;
  private streamTrail: Vec2[] = [];

  private streamRenderer!: StreamRenderer;
  private hud!: GameplayHud;
  private overlay!: ResultAndPauseOverlay;
  private actors!: PlayfieldActors;
  private cameraFeel!: CameraFeel;
  private slapstick!: SlapstickEffects;
  private onboarding!: OnboardingToast;
  private readonly sfx = new SoundEffects();
  private readonly progress = new ProgressService(new IndexedDbStorageAdapter());
  private userMutatedMute = false;
  private userWonThisSession = false;
  private isDisposed = false;
  private attemptToken = 0;

  constructor() { super({ key: 'GameScene' }); }

  init(data?: { levelId?: number; seed?: number; characterId?: string; reducedMotion?: boolean }): void {
    this.currentLevel = defaultLevelGenerator.getLevel(data?.levelId ?? 1, data?.seed).level;
    this.selectedCharacterId = data?.characterId ?? DEFAULT_CHARACTER_ID;
    this.reducedMotion = data?.reducedMotion ?? false;
  }

  preload(): void {
    if (!this.textures.exists('brand-logo')) { this.load.image('brand-logo', '/assets/branding/logo.png'); }
    preloadCharacterSprites(this);
  }

  create(): void {
    this.flowState = 'aiming'; this.attemptToken += 1; this.aimState = createDefaultAimState();
    this.attempts = 0; this.bestStars = 0; this.lastHit = null; this.lastEarnedCoins = 0;
    this.resetFlightBuffers(); this.userMutatedMute = false; this.userWonThisSession = false; this.isDisposed = false;
    bindCenteredPlayfieldCamera(this);
    renderBathroomBackdrop(this);
    this.actors = createPlayfieldActors(this, this.currentLevel, this.selectedCharacterId, this.reducedMotion);
    this.cameraFeel = new CameraFeel(this, this.reducedMotion);
    this.slapstick = new SlapstickEffects(this);
    this.slapstick.setReducedMotion(this.reducedMotion);
    this.onboarding = new OnboardingToast(
      this,
      (hintId) => { void this.progress.dismissHints([hintId]).catch((e: unknown) => { console.warn(e); }); },
      () => { void this.progress.dismissHints(ALL_ONBOARDING_HINT_IDS).catch((e: unknown) => { console.warn(e); }); }
    );
    this.streamRenderer = new StreamRenderer(this);
    this.streamRenderer.setReducedMotion(this.reducedMotion);

    this.hud = new GameplayHud(this, this.currentLevel.id, {
      onAngleChange: (deg) => { this.applyAim(setAimAngle(this.aimState, deg)); },
      onPressureChange: (pct) => { this.applyAim(setAimPressure(this.aimState, pct)); },
      onShoot: () => { this.launchShot(); },
      onPause: () => { this.togglePause(); },
      onToggleMute: () => {
        this.userMutatedMute = true;
        this.sfx.setMuted(!this.sfx.isMuted());
        void this.progress.setSoundMuted(this.sfx.isMuted()).catch((e: unknown) => { console.warn('Mute failed:', e); });
        this.syncHudAndWindow();
      }
    });
    this.overlay = new ResultAndPauseOverlay(this, {
      onResume: () => { this.resumeFromPause(); }, onRestart: () => { this.restartAttempt(); },
      onNextLevel: () => { this.advanceToNextLevel(); }, onHome: () => { this.scene.start('MenuScene'); },
      onCoinTick: () => { this.sfx.playCoinChime(); }
    });

    bindGameInputAndLifecycle(this, {
      onAngleDelta: (steps) => { this.applyAim(nudgeAimAngle(this.aimState, steps)); },
      onPressureDelta: (steps) => { this.applyAim(nudgeAimPressure(this.aimState, steps)); },
      onShoot: () => { this.launchShot(); },
      onTogglePause: () => { this.togglePause(); },
      onRestart: () => { this.restartAttempt(); },
      onAimDrag: (wx, wy) => { this.applyAim(computeDragAim(this.aimState, this.currentLevel.spawnOrigin, wx, wy)); },
      onShutdown: () => { this.isDisposed = true; this.sfx.stopWaterJet(); },
      onBackgroundPause: () => {
        if (this.flowState === 'aiming' || this.flowState === 'resolving') { this.togglePause(); }
      }
    });
    this.renderPreview();
    this.syncHudAndWindow();

    void this.progress.load().then((snapshot) => {
      if (this.isDisposed || !this.sys.isActive()) { return; }
      if (!this.userWonThisSession) {
        this.bestStars = Math.max(this.bestStars, this.progress.getBestStarsForLevel(this.currentLevel.id)) as StarRating;
      }
      if (!this.userMutatedMute) { this.sfx.setMuted(snapshot.soundMuted); }
      this.reducedMotion = snapshot.reducedMotion;
      this.applyReducedMotion(snapshot.reducedMotion);
      const hint = selectContextualHint(this.currentLevel, snapshot.dismissedHints);
      if (hint !== null) { this.onboarding.show(hint); }
      this.syncHudAndWindow();
    }).catch((err: unknown) => { console.warn('Failed to load progress in GameScene:', err); });
  }

  override update(time: number, deltaMs: number): void {
    this.actors.updateCharacterAnim(deltaMs);
    if (this.flowState === 'aiming' && !this.reducedMotion) {
      this.renderPreview(time);
      return;
    }
    if (this.flowState !== 'resolving' || this.activeProjectile === null) { return; }
    if (this.anticipationRemainingMs > 0) {
      this.anticipationRemainingMs = Math.max(0, this.anticipationRemainingMs - deltaMs);
      return;
    }
    if (this.cameraFeel.consumeHitStop(deltaMs)) { return; }

    const stepOut = stepActiveFlight(this.activeProjectile, this.accumulatorSec, deltaMs / 1000, this.currentLevel);
    this.accumulatorSec = stepOut.nextAccumulatorSec;
    this.activeProjectile = stepOut.nextProjectile;
    this.streamTrail.push(...stepOut.appendedPoints);
    this.actors.updateDynamicObstacles(stepOut.nextProjectile.elapsedSec);
    this.cameraFeel.followProjectile(stepOut.nextProjectile);
    if (stepOut.bouncedThisFrame) {
      this.actors.triggerBounceAt(stepOut.nextProjectile);
      this.slapstick.trigger('bounce_boing', stepOut.nextProjectile);
      this.sfx.playBounce();
    }
    if (stepOut.finished !== null) {
      this.finishAttempt(stepOut.finished.point, stepOut.finished.kind, stepOut.finished.elapsedSec);
    }
    this.streamRenderer.renderLiveTrail(this.streamTrail, this.aimState.pressurePct, stepOut.nextProjectile.elapsedSec);
  }

  private applyAim(next: AimState): void {
    if (this.flowState !== 'aiming') { return; }
    this.aimState = next;
    this.actors.onAim(next.angleDeg);
    this.sfx.playAimTick();
    this.renderPreview();
    this.syncHudAndWindow();
  }

  private launchShot(): void {
    if (this.flowState !== 'aiming') { return; }
    this.flowState = 'resolving';
    this.attempts += 1;
    this.accumulatorSec = 0;
    this.anticipationRemainingMs = this.reducedMotion ? 0 : ANIMATION_CONFIG.anticipationDurationMs;
    this.activeProjectile = createProjectileState(this.aimState.angleDeg, this.aimState.pressurePct, this.currentLevel);
    this.streamTrail = [{ x: this.activeProjectile.x, y: this.activeProjectile.y }];
    this.streamRenderer.clearPreview();
    this.hud.setInteractiveEnabled(false);
    this.actors.onShoot();
    this.sfx.playLaunch();
    this.sfx.startWaterJet();
    this.slapstick.trigger('launch_squirt', this.currentLevel.spawnOrigin);
    this.syncHudAndWindow();
  }

  private finishAttempt(impactPoint: Vec2, collisionKind: 'target' | 'blocker' | 'floor' | 'bounds', elapsedSec: number): void {
    this.activeProjectile = null;
    this.anticipationRemainingMs = 0;
    this.sfx.stopWaterJet();
    this.cameraFeel.triggerHitStop();
    const outcome = evaluateAttemptOutcome(impactPoint, this.currentLevel, elapsedSec, this.attempts, collisionKind);
    this.lastHit = outcome.hit;

    if (outcome.hit) {
      this.userWonThisSession = true;
      this.lastEarnedCoins = 0;
      this.sfx.playSplashSuccess();
      this.actors.playWinReaction();
      this.cameraFeel.emphasizeWin();
      this.slapstick.trigger('target_splash', impactPoint, this.attempts);
      this.bestStars = Math.max(this.bestStars, outcome.starsEarned) as StarRating;
      const token = this.attemptToken;
      submitWinReward(this.progress, this.currentLevel, outcome, this.attempts, (reward, best) => {
        if (this.isDisposed || !this.sys.isActive() || token !== this.attemptToken) { return; }
        this.flowState = 'result';
        this.lastEarnedCoins = reward?.breakdown.totalCoins ?? 0;
        if (this.lastEarnedCoins > 0) { this.sfx.playCoinChime(); }
        this.bestStars = Math.max(this.bestStars, best) as StarRating;
        const rightX = this.currentLevel.targetOpening.x + this.currentLevel.targetOpening.width;
        this.overlay.showResult(outcome, this.attempts, rightX, reward);
        this.syncHudAndWindow();
      });
    } else {
      this.flowState = 'result';
      if (collisionKind === 'blocker') { this.sfx.playObstacleHit(); } else { this.sfx.playMissBonk(); }
      this.actors.playMissReaction();
      this.slapstick.trigger('miss_splat', impactPoint, this.attempts);
      const rightX = this.currentLevel.targetOpening.x + this.currentLevel.targetOpening.width;
      this.overlay.showResult(outcome, this.attempts, rightX);
    }
    this.syncHudAndWindow();
  }

  private togglePause(): void {
    if (this.flowState === 'aiming' || (this.flowState === 'resolving' && this.activeProjectile !== null)) {
      this.flowState = 'paused';
      this.sfx.stopWaterJet();
      this.hud.setInteractiveEnabled(false);
      this.overlay.showPause();
      this.syncHudAndWindow();
    } else if (this.flowState === 'paused') { this.resumeFromPause(); }
  }

  private resumeFromPause(): void {
    if (this.flowState !== 'paused') { return; }
    this.overlay.hide();
    this.accumulatorSec = 0;
    this.flowState = this.activeProjectile !== null ? 'resolving' : 'aiming';
    if (this.flowState === 'resolving') { this.sfx.startWaterJet(); }
    this.hud.setInteractiveEnabled(this.flowState === 'aiming');
    this.syncHudAndWindow();
  }

  private restartAttempt(): void {
    this.overlay.hide();
    this.sfx.stopWaterJet();
    this.streamRenderer.clearStream();
    this.resetFlightBuffers();
    this.flowState = 'aiming';
    this.attemptToken += 1;
    if (this.lastHit === true) { this.attempts = 0; this.lastHit = null; this.lastEarnedCoins = 0; }
    this.actors.resetPose();
    this.cameraFeel.reset();
    this.hud.setInteractiveEnabled(true);
    this.renderPreview();
    this.syncHudAndWindow();
  }

  private resetFlightBuffers(): void {
    this.activeProjectile = null;
    this.accumulatorSec = 0;
    this.anticipationRemainingMs = 0;
    this.streamTrail = [];
  }

  private advanceToNextLevel(): void {
    startNextLevelScene(this, this.progress, this.currentLevel.id, this.selectedCharacterId, this.reducedMotion);
  }

  private applyReducedMotion(enabled: boolean): void {
    this.actors.setReducedMotion(enabled); this.cameraFeel.setReducedMotion(enabled);
    this.streamRenderer.setReducedMotion(enabled); this.slapstick.setReducedMotion(enabled);
    this.overlay.setReducedMotion(enabled);
  }

  private renderPreview(phaseTimeMs = 0): void {
    const preview = simulateTrajectoryPreview(this.aimState.angleDeg, this.aimState.pressurePct, this.currentLevel);
    this.streamRenderer.renderPreview(preview.points, phaseTimeMs);
  }

  private syncHudAndWindow(): void {
    const snap = this.progress.getSnapshot();
    this.hud.updateAim(this.aimState);
    this.hud.updateStatus(this.attempts, this.bestStars, this.sfx.isMuted(), this.currentLevel.windAccelX ?? 0);
    publishGameWindowState({
      flowState: this.flowState, level: this.currentLevel, aim: this.aimState,
      attempts: this.attempts, bestStars: this.bestStars, lastHit: this.lastHit,
      soundMuted: this.sfx.isMuted(), reducedMotion: this.reducedMotion,
      coinBalance: snap.coinBalance, selectedCharacterId: this.selectedCharacterId,
      unlockedCharacterIds: snap.unlockedCharacterIds, lastEarnedCoins: this.lastEarnedCoins
    });
  }
}
