export interface ScoreInput {
  basePoints: number;
  completedStationsBefore: number;
  failedAttempts: number;
  elapsedMs: number;
}

export interface StationScoreBreakdown {
  basePoints: number;
  orderBonus: number;
  speedBonus: number;
  attemptPenalty: number;
  total: number;
}

export function calculateStationScore(input: ScoreInput): StationScoreBreakdown {
  const orderBonus = Math.max(0, 40 - input.completedStationsBefore * 10);
  const speedBonus = calculateSpeedBonus(input.elapsedMs);
  const attemptPenalty = input.failedAttempts * 5;
  const total = Math.max(
    0,
    input.basePoints + orderBonus + speedBonus - attemptPenalty,
  );

  return {
    basePoints: input.basePoints,
    orderBonus,
    speedBonus,
    attemptPenalty,
    total,
  };
}

export function calculateDemoStationScore(input: ScoreInput): number {
  return calculateStationScore(input).total;
}

function calculateSpeedBonus(elapsedMs: number): number {
  const elapsedMinutes = elapsedMs / 60000;

  if (elapsedMinutes <= 2) {
    return 30;
  }

  if (elapsedMinutes <= 5) {
    return 20;
  }

  if (elapsedMinutes <= 10) {
    return 10;
  }

  return 0;
}
