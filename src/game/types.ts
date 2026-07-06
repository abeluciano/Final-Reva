export type StationType = "saint-chat" | "challenge" | "final-treasure";

export type StationStatus = "locked" | "available" | "completed";

export type SaintPlacementMode = "floor" | "fixed-front";

export interface SaintMockAnswer {
  keywords: string[];
  answer: string;
}

export interface Saint {
  id: string;
  saintName: string;
  displayName: string;
  description: string;
  initialMessage: string;
  greetingText: string;
  fallbackSpeechText: string;
  voiceProfile?: string;
  modelUrl?: string;
  mockAnswers: SaintMockAnswer[];
  defaultAnswer: string;
}

export interface Station {
  id: string;
  name: string;
  type: StationType;
  qrCode: string;
  qrImage?: string;
  saintId?: string;
  question?: string;
  correctAnswer?: string;
  hint: string;
  basePoints: number;
  introNarrationText: string;
  challengeNarrationText: string;
  hintNarrationText?: string;
  saintPlacementMode: SaintPlacementMode;
}

export interface StationProgress {
  status: StationStatus;
  unlockedAt?: number;
  completedAt?: number;
  attempts: number;
}

export interface RankingEntry {
  teamName: string;
  score: number;
  completedStations: number;
  lastUpdated: number;
  isCurrentTeam?: boolean;
}

export interface GameState {
  isStarted: boolean;
  teamName: string;
  startedAt?: number;
  currentStationId?: string;
  stationProgress: Record<string, StationProgress>;
  score: number;
  ranking: RankingEntry[];
  log: string[];
}

export interface BrowserCapabilities {
  webXr: boolean;
  mediaDevices: boolean;
  barcodeDetector: boolean;
  speechRecognition: boolean;
  speechSynthesis: boolean;
}
