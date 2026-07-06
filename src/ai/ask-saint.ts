export interface SaintAnswer {
  text: string;
  source: "mock" | "api";
}

export interface SaintAnswerProvider {
  askSaint: (saintName: string, question: string) => Promise<SaintAnswer>;
}

import { mockAskSaint } from "./mock-saint-provider";

export async function askSaint(
  saintName: string,
  question: string,
): Promise<SaintAnswer> {
  return mockAskSaint(saintName, question);
}

