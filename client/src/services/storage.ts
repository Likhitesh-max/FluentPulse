import type { SavedPhrase, SessionRecord } from '../types';

const SESSIONS_KEY = 'fluentpulse_sessions_v1';
const PHRASES_KEY = 'fluentpulse_phrases_v1';

export function loadSessions(): SessionRecord[] {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    return raw ? (JSON.parse(raw) as SessionRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveSession(record: SessionRecord): SessionRecord[] {
  const existing = loadSessions();
  const updated = [record, ...existing].slice(0, 50);
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(updated));
  return updated;
}

export function loadSavedPhrases(): SavedPhrase[] {
  try {
    const raw = localStorage.getItem(PHRASES_KEY);
    return raw ? (JSON.parse(raw) as SavedPhrase[]) : [];
  } catch {
    return [];
  }
}

export function addSavedPhrase(phrase: string, note: string): SavedPhrase[] {
  const existing = loadSavedPhrases();
  if (existing.some((p) => p.phrase.toLowerCase() === phrase.toLowerCase())) {
    return existing;
  }
  const updated: SavedPhrase[] = [
    {
      id: crypto.randomUUID(),
      phrase,
      note,
      savedAt: new Date().toISOString(),
    },
    ...existing,
  ];
  localStorage.setItem(PHRASES_KEY, JSON.stringify(updated));
  return updated;
}

export function removeSavedPhrase(id: string): SavedPhrase[] {
  const updated = loadSavedPhrases().filter((p) => p.id !== id);
  localStorage.setItem(PHRASES_KEY, JSON.stringify(updated));
  return updated;
}

export function calculateStreakDays(sessions: SessionRecord[]): number {
  if (sessions.length === 0) return 0;
  const uniqueDays = Array.from(
    new Set(sessions.map((s) => new Date(s.createdAt).toISOString().slice(0, 10)))
  ).sort((a, b) => (a < b ? 1 : -1));

  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);

  if (uniqueDays[0] !== today && uniqueDays[0] !== yesterday) {
    return 0;
  }

  let streak = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    const prev = new Date(uniqueDays[i - 1]).getTime();
    const curr = new Date(uniqueDays[i]).getTime();
    if (Math.round((prev - curr) / 86_400_000) === 1) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}
