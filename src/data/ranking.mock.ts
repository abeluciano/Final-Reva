import type { RankingEntry } from "../game/types";

const now = Date.now();

export const rankingMock: RankingEntry[] = [
  {
    teamName: "Equipo Signum",
    score: 420,
    completedStations: 4,
    lastUpdated: now - 1000 * 60 * 8,
  },
  {
    teamName: "Exploradores FSC",
    score: 310,
    completedStations: 3,
    lastUpdated: now - 1000 * 60 * 14,
  },
  {
    teamName: "Rumbo al Tesoro",
    score: 180,
    completedStations: 2,
    lastUpdated: now - 1000 * 60 * 21,
  },
];
