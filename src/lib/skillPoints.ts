import {
  BASE_ELO,
  GAME_MODES,
  MODE_WEIGHTS,
  SECONDARY_BONUS_RATE,
  type GameMode,
} from './constants';
import type { FilteredUnifiedEntry } from '../types/data';

export interface ModeScoreBreakdown {
  mode: GameMode;
  elo: number;
  weight: number;
  weightedScore: number;
  isAnchor: boolean;
  bonusContribution: number;
}

export interface SkillPointsSimulation {
  validModesCount: number;
  anchorMode: GameMode | null;
  anchorScore: number;
  bonusScore: number;
  totalExact: number;
  totalRounded: number;
  modes: ModeScoreBreakdown[];
}

export interface RankEstimate {
  estimatedRank: number;
  totalActive: number;
  above: FilteredUnifiedEntry | null;
  below: FilteredUnifiedEntry | null;
}

/**
 * Arredondamento "round half to even" (Python `round()`), evitando desvios de 1 ponto
 * na comparação direta com os valores emitidos por `relic_ranking.py`.
 */
export function roundHalfToEven(value: number, decimals = 0): number {
  if (!Number.isFinite(value)) return 0;
  const factor = Math.pow(10, decimals);
  const scaled = value * factor;
  const floor = Math.floor(scaled);
  const diff = Math.abs(scaled - floor);
  const EPS = 1e-10;
  let rounded: number;
  if (Math.abs(diff - 0.5) < EPS) {
    rounded = floor % 2 === 0 ? floor : floor + 1;
  } else {
    rounded = Math.round(scaled);
  }
  return rounded / factor;
}

export function calculateSkillPoints(
  elos: Partial<Record<GameMode, number | null | undefined>>,
): SkillPointsSimulation {
  const valid: Array<{ mode: GameMode; elo: number; weight: number; weightedScore: number }> = [];

  for (const mode of GAME_MODES) {
    const raw = elos[mode];
    if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) continue;
    const clampedElo = Math.min(3500, Math.max(1, raw));
    const weight = MODE_WEIGHTS[mode];
    const weightedScore = BASE_ELO + (clampedElo - BASE_ELO) * weight;
    valid.push({ mode, elo: clampedElo, weight, weightedScore });
  }

  if (valid.length === 0) {
    return {
      validModesCount: 0,
      anchorMode: null,
      anchorScore: 0,
      bonusScore: 0,
      totalExact: 0,
      totalRounded: 0,
      modes: [],
    };
  }

  // Tie-break idêntico ao relic_ranking.py: (weightedScore, weight, elo)
  const sorted = [...valid].sort((a, b) => {
    if (b.weightedScore !== a.weightedScore) return b.weightedScore - a.weightedScore;
    if (b.weight !== a.weight) return b.weight - a.weight;
    return b.elo - a.elo;
  });

  const anchor = sorted[0];
  let bonusRaw = 0;

  const modes: ModeScoreBreakdown[] = GAME_MODES.map((mode) => {
    const found = valid.find((v) => v.mode === mode);
    if (!found) {
      return {
        mode,
        elo: 0,
        weight: MODE_WEIGHTS[mode],
        weightedScore: 0,
        isAnchor: false,
        bonusContribution: 0,
      };
    }
    const isAnchor = found.mode === anchor.mode;
    const contrib = isAnchor
      ? 0
      : SECONDARY_BONUS_RATE * Math.max(0, found.weightedScore - BASE_ELO);
    if (!isAnchor) bonusRaw += contrib;
    return {
      mode,
      elo: found.elo,
      weight: found.weight,
      weightedScore: roundHalfToEven(found.weightedScore, 1),
      isAnchor,
      bonusContribution: roundHalfToEven(contrib, 1),
    };
  });

  const totalExact = roundHalfToEven(anchor.weightedScore + bonusRaw, 1);

  return {
    validModesCount: valid.length,
    anchorMode: anchor.mode,
    anchorScore: roundHalfToEven(anchor.weightedScore, 1),
    bonusScore: roundHalfToEven(bonusRaw, 1),
    totalExact,
    totalRounded: roundHalfToEven(totalExact, 0),
    modes,
  };
}

export function estimateRank(
  simulatedSp: number,
  activeMainEntries: readonly FilteredUnifiedEntry[],
): RankEstimate {
  const ordered = [...activeMainEntries].sort((a, b) => b.skill_points - a.skill_points);
  const higherCount = ordered.filter((e) => e.skill_points > simulatedSp).length;
  const above = higherCount > 0 ? ordered[higherCount - 1] : null;
  const below = higherCount < ordered.length ? ordered[higherCount] : null;

  return {
    estimatedRank: higherCount + 1,
    totalActive: ordered.length,
    above,
    below,
  };
}
