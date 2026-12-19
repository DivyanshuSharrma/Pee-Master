import type Phaser from 'phaser';
import type { AttemptResult, GameFlowState, LevelDefinition, StarRating } from '../core/levelTypes';
import { defaultLevelGenerator } from '../levels/levelGenerator';
import type { ProgressService } from '../progression/progressService';
import type { AimState } from '../simulation/aimControls';
import type { RewardDisplayData } from '../ui/ResultAndPauseOverlay';

export function startNextLevelScene(
  scene: Phaser.Scene,
  progress: ProgressService,
  currentLevelId: number,
  selectedCharacterId: string,
  reducedMotion: boolean
): void {
  const nextLevelId = currentLevelId + 1;
  const generated = defaultLevelGenerator.getLevel(nextLevelId);
  void progress.setCurrentLevel(nextLevelId, generated.level.seed).catch((err: unknown) => {
    console.warn('Failed to save next level index:', err);
  });
  scene.scene.restart({
    levelId: nextLevelId,
    characterId: selectedCharacterId,
    reducedMotion,
    ...(generated.level.seed === undefined ? {} : { seed: generated.level.seed })
  });
}

export function submitWinReward(
  progress: ProgressService,
  level: LevelDefinition,
  outcome: AttemptResult,
  attempts: number,
  onDone: (reward: RewardDisplayData | undefined, bestStars: StarRating) => void
): void {
  void progress
    .recordLevelCompletion(
      {
        levelId: level.id,
        hit: true,
        accuracyPct: outcome.accuracyPct,
        starsEarned: outcome.starsEarned,
        attemptsUsed: attempts
      },
      outcome.starsEarned,
      undefined,
      level.seed
    )
    .then((grant) => {
      onDone(
        { breakdown: grant.breakdown, walletBalance: grant.newWalletBalance },
        progress.getBestStarsForLevel(level.id)
      );
    })
    .catch((err: unknown) => {
      console.warn('Reward persist failed:', err);
      onDone(undefined, progress.getBestStarsForLevel(level.id));
    });
}

export function publishGameWindowState(params: {
  flowState: GameFlowState;
  level: LevelDefinition;
  aim: AimState;
  attempts: number;
  bestStars: StarRating;
  lastHit: boolean | null;
  soundMuted: boolean;
  reducedMotion: boolean;
  coinBalance: number;
  selectedCharacterId: string;
  unlockedCharacterIds: readonly string[];
  lastEarnedCoins: number;
}): void {
  window.__PEE_MASTER_GAME__ = {
    scene: 'game',
    flowState: params.flowState,
    levelId: params.level.id,
    levelSeed: params.level.seed ?? null,
    angleDeg: params.aim.angleDeg,
    pressurePct: params.aim.pressurePct,
    attempts: params.attempts,
    bestStars: params.bestStars,
    lastHit: params.lastHit,
    soundMuted: params.soundMuted,
    reducedMotion: params.reducedMotion,
    coinBalance: params.coinBalance,
    selectedCharacterId: params.selectedCharacterId,
    unlockedCharacterIds: params.unlockedCharacterIds,
    lastEarnedCoins: params.lastEarnedCoins
  };
}
