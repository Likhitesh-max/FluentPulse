import type {
  BackendStatus,
  CefrLevel,
  CoachingReport,
  HintSuggestion,
  TranscriptTurn,
} from '../types';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '';
const AI_SETTINGS_KEY = 'fluentpulse_ai_settings_v1';

export interface AiEngineSettings {
  provider: 'auto' | 'groq' | 'gemini' | 'demo';
  apiKey: string;
}

export function loadAiSettings(): AiEngineSettings {
  try {
    const raw = localStorage.getItem(AI_SETTINGS_KEY);
    return raw ? (JSON.parse(raw) as AiEngineSettings) : { provider: 'auto', apiKey: '' };
  } catch {
    return { provider: 'auto', apiKey: '' };
  }
}

export function saveAiSettings(settings: AiEngineSettings): void {
  localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify(settings));
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const ai = loadAiSettings();
  const extraHeaders: Record<string, string> = {};
  if (ai.provider !== 'auto') extraHeaders['x-ai-provider'] = ai.provider;
  if (ai.apiKey.trim()) extraHeaders['x-ai-key'] = ai.apiKey.trim();

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...extraHeaders,
      ...(init?.headers || {}),
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${res.status})`);
  }

  return res.json() as Promise<T>;
}

export async function fetchBackendStatus(): Promise<BackendStatus> {
  const [voice, el, coach] = await Promise.all([
    requestJson<{ configured: boolean }>('/api/voice/status').catch(() => ({ configured: false })),
    requestJson<{ configured: boolean; agentId: string | null }>('/api/elevenlabs/status'),
    requestJson<{ configured: boolean; provider: 'groq' | 'gemini' | 'demo'; model: string }>(
      '/api/coach/status'
    ),
  ]);

  return {
    fishAudioConfigured: voice.configured,
    elevenlabsConfigured: el.configured,
    elevenlabsAgentId: el.agentId,
    openaiConfigured: coach.configured,
    aiProvider: coach.provider,
    openaiModel: coach.model,
  };
}

export async function synthesizeSpeech(text: string, speed?: number): Promise<Blob> {
  const res = await fetch(`${API_BASE}/api/voice/tts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, ...(speed !== undefined ? { speed } : {}) }),
  });

  if (!res.ok) {
    throw new Error(`TTS failed (${res.status})`);
  }

  return res.blob();
}

export async function transcribeAudio(blob: Blob): Promise<string> {
  const res = await fetch(`${API_BASE}/api/voice/stt`, {
    method: 'POST',
    headers: { 'Content-Type': blob.type || 'audio/webm' },
    body: blob,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Transcription failed (${res.status})`);
  }

  const data = (await res.json()) as { text?: string };
  return data.text || '';
}

export async function fetchElevenLabsSignedUrl(agentId?: string): Promise<{
  signedUrl: string;
  agentId: string;
}> {
  const query = agentId ? `?agentId=${encodeURIComponent(agentId)}` : '';
  return requestJson(`/api/elevenlabs/signed-url${query}`);
}

export async function analyzeConversation(params: {
  scenarioTitle: string;
  level: CefrLevel;
  transcript: TranscriptTurn[];
}): Promise<CoachingReport> {
  return requestJson('/api/coach/analyze', {
    method: 'POST',
    body: JSON.stringify({
      scenarioTitle: params.scenarioTitle,
      level: params.level,
      transcript: params.transcript.map((t) => ({ speaker: t.speaker, text: t.text })),
    }),
  });
}

export async function fetchHintSuggestions(params: {
  scenarioTitle: string;
  level: CefrLevel;
  recentTurns: TranscriptTurn[];
}): Promise<{ mode: 'live' | 'demo'; suggestions: HintSuggestion[] }> {
  return requestJson('/api/coach/hint', {
    method: 'POST',
    body: JSON.stringify({
      scenarioTitle: params.scenarioTitle,
      level: params.level,
      recentTurns: params.recentTurns.slice(-6).map((t) => ({ speaker: t.speaker, text: t.text })),
    }),
  });
}

export async function sendFallbackTurn(params: {
  userName?: string;
  scenarioTitle: string;
  scenarioPrompt: string;
  level: CefrLevel;
  history: TranscriptTurn[];
  userMessage: string;
}): Promise<{ mode: 'live' | 'demo'; reply: string }> {
  return requestJson('/api/coach/turn', {
    method: 'POST',
    body: JSON.stringify({
      userName: params.userName,
      scenarioTitle: params.scenarioTitle,
      scenarioPrompt: params.scenarioPrompt,
      level: params.level,
      history: params.history.slice(-12).map((t) => ({ speaker: t.speaker, text: t.text })),
      userMessage: params.userMessage,
    }),
  });
}
