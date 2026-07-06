import { saintsMock } from "../data/saints.mock";
import { normalizeChallengeText } from "../game/challenge";
import type { SaintAnswer } from "./ask-saint";

export async function mockAskSaint(
  saintName: string,
  question: string,
): Promise<SaintAnswer> {
  const normalizedSaintName = normalizeChallengeText(saintName);
  const normalizedQuestion = normalizeChallengeText(question);
  const saint =
    saintsMock.find(
      (candidate) =>
        normalizeChallengeText(candidate.saintName) === normalizedSaintName ||
        normalizeChallengeText(candidate.displayName) === normalizedSaintName,
    ) ?? saintsMock[0];

  const matchedAnswer = saint.mockAnswers.find((answer) =>
    answer.keywords.some((keyword) =>
      normalizedQuestion.includes(normalizeChallengeText(keyword)),
    ),
  );

  return {
    text: matchedAnswer?.answer ?? saint.defaultAnswer,
    source: "mock",
  };
}

