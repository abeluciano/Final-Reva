import type { RankingEntry } from "./types";

export function updateLocalRanking(
  ranking: RankingEntry[],
  teamName: string,
  score: number,
  completedStations: number,
  now = Date.now(),
): RankingEntry[] {
  const otherEntries = ranking.filter((entry) => !entry.isCurrentTeam);
  const currentEntry: RankingEntry = {
    teamName,
    score,
    completedStations,
    lastUpdated: now,
    isCurrentTeam: true,
  };

  return [...otherEntries, currentEntry].sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }

    return b.completedStations - a.completedStations;
  });
}
