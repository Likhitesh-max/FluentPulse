export type CefrLevel = 'A1-A2' | 'B1-B2' | 'C1-C2';

export interface Scenario {
  id: string;
  title: string;
  category: string;
  description: string;
  starterPrompt: string;
  aiOpener: string;
  icon: string;
}

export interface TranscriptTurn {
  id: string;
  speaker: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface CorrectionItem {
  original: string;
  corrected: string;
  explanation: string;
}

export interface UpgradedPhrase {
  basic: string;
  natural: string;
  context: string;
}

export interface CoachingReport {
  mode: 'live' | 'demo';
  overallScore: number;
  scores: {
    grammar: number;
    vocabulary: number;
    fluency: number;
  };
  summary: string;
  corrections: CorrectionItem[];
  upgradedPhrases: UpgradedPhrase[];
  nextSteps: string[];
}

export interface HintSuggestion {
  phrase: string;
  tone: string;
}

export interface SavedPhrase {
  id: string;
  phrase: string;
  note: string;
  savedAt: string;
}

export interface SessionRecord {
  id: string;
  scenarioTitle: string;
  level: CefrLevel;
  durationSeconds: number;
  turnCount: number;
  report: CoachingReport;
  createdAt: string;
}

export interface BackendStatus {
  fishAudioConfigured: boolean;
  elevenlabsConfigured: boolean;
  elevenlabsAgentId: string | null;
  openaiConfigured: boolean;
  aiProvider: 'groq' | 'gemini' | 'demo';
  openaiModel: string;
}
