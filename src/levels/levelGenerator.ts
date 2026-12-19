import type { LevelDefinition } from '../core/levelTypes';
import { buildDifficultyProfile, scoreLevelDifficulty } from './difficultyModel';
import { LEVEL_1 } from './level1';
import { LEVEL_GEN_CONFIG, type LevelGenConfig } from './levelConfig';
import { createFallbackLevel, generateCandidateLevel } from './levelGrammar';
import { validateLevelGeometry, validateLevelSolvability } from './levelValidator';
import { deriveLevelSeed, SeededRng } from './seededRng';

export interface GeneratedLevelResult {
  readonly level: LevelDefinition;
  readonly attemptsUsed: number;
  readonly usedFallback: boolean;
  readonly solutionCount: number;
  readonly generationMs: number;
}

/**
 * Deterministic, cached procedural level generator with geometry + physics solvability gates
 * and guaranteed valid fallback.
 */
export class ProceduralLevelGenerator {
  private readonly config: LevelGenConfig;
  private readonly cache = new Map<string, GeneratedLevelResult>();

  constructor(config: LevelGenConfig = LEVEL_GEN_CONFIG) {
    this.config = config;
  }

  clearCache(): void {
    this.cache.clear();
  }

  getCacheSize(): number {
    return this.cache.size;
  }

  getLevel(levelIndex: number, explicitSeed?: number): GeneratedLevelResult {
    const safeLevel = Math.max(1, Math.floor(Number.isFinite(levelIndex) ? levelIndex : 1));
    const defaultL1Seed = deriveLevelSeed(1, this.config.generatorVersion);
    if (safeLevel === 1 && (explicitSeed === undefined || explicitSeed === defaultL1Seed)) {
      return {
        level: {
          ...LEVEL_1,
          seed: defaultL1Seed,
          generatorVersion: this.config.generatorVersion,
          difficultyScore: 10,
          isReliefLevel: false,
          isFallback: false
        },
        attemptsUsed: 0,
        usedFallback: false,
        solutionCount: 1,
        generationMs: 0
      };
    }

    const seed = explicitSeed ?? deriveLevelSeed(safeLevel, this.config.generatorVersion);
    const cacheKey = `${String(this.config.generatorVersion)}:${String(safeLevel)}:${String(seed)}`;
    const cached = this.cache.get(cacheKey);
    if (cached !== undefined) {
      return cached;
    }

    const startMs = performance.now();
    const profile = buildDifficultyProfile(safeLevel, this.config);
    const rng = new SeededRng(seed);

    for (let attempt = 1; attempt <= this.config.maxGenerationAttempts; attempt += 1) {
      const candidate = generateCandidateLevel(safeLevel, seed, profile, rng, this.config);
      const geom = validateLevelGeometry(candidate);
      if (!geom.valid) {
        continue;
      }

      const difficultyScore = scoreLevelDifficulty(candidate, this.config);
      if (difficultyScore < profile.minExpectedScore || difficultyScore > profile.maxExpectedScore) {
        continue;
      }

      const solvability = validateLevelSolvability(candidate, this.config);
      if (!solvability.valid) {
        continue;
      }

      const validatedLevel: LevelDefinition = {
        ...candidate,
        difficultyScore
      };
      const result: GeneratedLevelResult = {
        level: validatedLevel,
        attemptsUsed: attempt,
        usedFallback: false,
        solutionCount: solvability.solutionCount,
        generationMs: Math.round((performance.now() - startMs) * 100) / 100
      };
      this.storeInCache(cacheKey, result);
      return result;
    }

    const fallbackBase = createFallbackLevel(safeLevel, seed, profile, this.config);
    const fallbackSolvability = validateLevelSolvability(fallbackBase, this.config);
    const fallbackResult: GeneratedLevelResult = {
      level: {
        ...fallbackBase,
        difficultyScore: scoreLevelDifficulty(fallbackBase, this.config)
      },
      attemptsUsed: this.config.maxGenerationAttempts,
      usedFallback: true,
      solutionCount: fallbackSolvability.solutionCount,
      generationMs: Math.round((performance.now() - startMs) * 100) / 100
    };
    this.storeInCache(cacheKey, fallbackResult);
    return fallbackResult;
  }

  private storeInCache(key: string, result: GeneratedLevelResult): void {
    if (this.cache.size >= this.config.cacheMaxEntries) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey !== undefined) {
        this.cache.delete(oldestKey);
      }
    }
    this.cache.set(key, result);
  }
}

export const defaultLevelGenerator = new ProceduralLevelGenerator();
