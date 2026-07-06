import type { GameState, RankingEntry, Station, StationProgress } from "./types";
import { evaluateChallengeAnswer } from "./challenge";
import { updateLocalRanking } from "./ranking";
import {
  type StationScoreBreakdown,
  calculateDemoStationScore,
  calculateStationScore,
} from "./scoring";

const defaultTeamName = "Equipo demo";

export type SubmitStationAnswerResult =
  | {
      ok: true;
      message: string;
      stationScore: number;
      scoreBreakdown: StationScoreBreakdown;
    }
  | {
      ok: false;
      message: string;
      attempts: number;
    };

export function createInitialGameState(
  stations: Station[],
  ranking: RankingEntry[],
): GameState {
  return {
    isStarted: false,
    teamName: defaultTeamName,
    currentStationId: stations[0]?.id,
    stationProgress: createLockedProgress(stations),
    score: 0,
    ranking,
    log: ["Sistema listo para iniciar la busqueda."],
  };
}

export function startGame(
  state: GameState,
  stations: Station[],
  teamName: string,
  now = Date.now(),
): GameState {
  const firstStation = stations[0];
  const normalizedTeamName = teamName.trim() || defaultTeamName;
  const stationProgress = { ...state.stationProgress };

  if (firstStation) {
    stationProgress[firstStation.id] = {
      ...stationProgress[firstStation.id],
      status: "available",
      unlockedAt: now,
    };
  }

  return {
    ...state,
    isStarted: true,
    teamName: normalizedTeamName,
    startedAt: now,
    currentStationId: firstStation?.id,
    stationProgress,
    ranking: updateLocalRanking(state.ranking, normalizedTeamName, state.score, 0, now),
    log: [
      `Busqueda iniciada para ${normalizedTeamName}.`,
      "Primera estacion disponible en modo web normal.",
      ...state.log,
    ],
  };
}

export function selectStation(state: GameState, stationId: string): GameState {
  return {
    ...state,
    currentStationId: stationId,
  };
}

export function unlockStationDemo(
  state: GameState,
  stationId: string,
  now = Date.now(),
): GameState {
  const progress = getStationProgress(state, stationId);

  if (progress.status === "completed") {
    return state;
  }

  return {
    ...state,
    currentStationId: stationId,
    stationProgress: {
      ...state.stationProgress,
      [stationId]: {
        ...progress,
        status: "available",
        unlockedAt: progress.unlockedAt ?? now,
      },
    },
    log: [`Estacion desbloqueada en demo: ${stationId}.`, ...state.log],
  };
}

export function completeStationDemo(
  state: GameState,
  stations: Station[],
  stationId: string,
  now = Date.now(),
): GameState {
  const station = stations.find((candidate) => candidate.id === stationId);
  const progress = getStationProgress(state, stationId);

  if (!station || progress.status === "completed") {
    return state;
  }

  const completedStationsBefore = countCompletedStations(state);
  const stationScore = calculateDemoStationScore({
    basePoints: station.basePoints,
    completedStationsBefore,
    failedAttempts: progress.attempts,
    elapsedMs: now - (progress.unlockedAt ?? state.startedAt ?? now),
  });
  const score = state.score + stationScore;
  const completedStations = completedStationsBefore + 1;

  return {
    ...state,
    score,
    stationProgress: {
      ...state.stationProgress,
      [stationId]: {
        ...progress,
        status: "completed",
        completedAt: now,
      },
    },
    ranking: updateLocalRanking(
      state.ranking,
      state.teamName,
      score,
      completedStations,
      now,
    ),
    log: [
      `Estacion completada: ${station.name}. +${stationScore} puntos.`,
      ...state.log,
    ],
  };
}

export function submitStationAnswer(
  state: GameState,
  stations: Station[],
  stationId: string,
  answer: string,
  now = Date.now(),
): { state: GameState; result: SubmitStationAnswerResult } {
  const station = stations.find((candidate) => candidate.id === stationId);

  if (!station) {
    return {
      state,
      result: {
        ok: false,
        message: "No se encontro la estacion seleccionada.",
        attempts: 0,
      },
    };
  }

  const progress = getStationProgress(state, stationId);

  if (progress.status === "locked") {
    return {
      state,
      result: {
        ok: false,
        message: "Escanea el QR de esta estacion antes de responder.",
        attempts: progress.attempts,
      },
    };
  }

  if (progress.status === "completed") {
    return {
      state,
      result: {
        ok: false,
        message: "Esta estacion ya fue completada.",
        attempts: progress.attempts,
      },
    };
  }

  if (!answer.trim()) {
    return {
      state,
      result: {
        ok: false,
        message: "Escribe una respuesta antes de enviarla.",
        attempts: progress.attempts,
      },
    };
  }

  const evaluation = evaluateChallengeAnswer(answer, station.correctAnswer);

  if (!evaluation.isCorrect) {
    const attempts = progress.attempts + 1;
    const nextState: GameState = {
      ...state,
      currentStationId: stationId,
      stationProgress: {
        ...state.stationProgress,
        [stationId]: {
          ...progress,
          attempts,
        },
      },
      log: [
        `Intento ${attempts} en ${station.name}: respuesta incorrecta.`,
        ...state.log,
      ],
    };

    return {
      state: nextState,
      result: {
        ok: false,
        message:
          "Respuesta incorrecta. Revisa la pista, conversa con el santo o intenta de nuevo.",
        attempts,
      },
    };
  }

  const completedStationsBefore = countCompletedStations(state);
  const elapsedMs = now - (progress.unlockedAt ?? state.startedAt ?? now);
  const scoreBreakdown = calculateStationScore({
    basePoints: station.basePoints,
    completedStationsBefore,
    failedAttempts: progress.attempts,
    elapsedMs,
  });
  const score = state.score + scoreBreakdown.total;
  const completedStations = completedStationsBefore + 1;
  const nextState: GameState = {
    ...state,
    currentStationId: stationId,
    score,
    stationProgress: {
      ...state.stationProgress,
      [stationId]: {
        ...progress,
        status: "completed",
        completedAt: now,
      },
    },
    ranking: updateLocalRanking(
      state.ranking,
      state.teamName,
      score,
      completedStations,
      now,
    ),
    log: [
      `Respuesta correcta en ${station.name}. +${scoreBreakdown.total} puntos.`,
      ...state.log,
    ],
  };

  return {
    state: nextState,
    result: {
      ok: true,
      message: `Correcto. ${station.name} completada.`,
      stationScore: scoreBreakdown.total,
      scoreBreakdown,
    },
  };
}

export function getStationProgress(
  state: GameState,
  stationId: string,
): StationProgress {
  return (
    state.stationProgress[stationId] ?? {
      status: "locked",
      attempts: 0,
    }
  );
}

export function countCompletedStations(state: GameState): number {
  return Object.values(state.stationProgress).filter(
    (progress) => progress.status === "completed",
  ).length;
}

function createLockedProgress(stations: Station[]): Record<string, StationProgress> {
  return stations.reduce<Record<string, StationProgress>>((progress, station) => {
    progress[station.id] = {
      status: "locked",
      attempts: 0,
    };

    return progress;
  }, {});
}
