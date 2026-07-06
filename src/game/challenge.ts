export interface ChallengeEvaluation {
  isCorrect: boolean;
  normalizedAnswer: string;
  normalizedExpected: string;
}

export function evaluateChallengeAnswer(
  answer: string,
  expectedAnswer?: string,
): ChallengeEvaluation {
  const normalizedAnswer = normalizeChallengeText(answer);
  const normalizedExpected = normalizeChallengeText(expectedAnswer ?? "");

  if (!normalizedExpected) {
    return {
      isCorrect: false,
      normalizedAnswer,
      normalizedExpected,
    };
  }

  const answerTokens = normalizedAnswer.split(" ").filter(Boolean);
  const isSingleTokenExpected = !normalizedExpected.includes(" ");
  const isCorrect = isSingleTokenExpected
    ? answerTokens.includes(normalizedExpected)
    : normalizedAnswer.includes(normalizedExpected);

  return {
    isCorrect,
    normalizedAnswer,
    normalizedExpected,
  };
}

export function normalizeChallengeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

