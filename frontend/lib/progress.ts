// Progress lives in the browser (localStorage). No login, no database.

const KEY = "skillquest-progress";
export type ProgressEntry = {
  bestScore: number;
  completed: boolean;
  lastMissed?: string[];
};
type Progress = Record<string, ProgressEntry>; // keyed by scenario id

export function getProgress(): Progress {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}

export function saveResult(scenarioId: string, score: number, won: boolean, lastMissed?: string[]) {
  const all = getProgress();
  const prev = all[scenarioId] ?? { bestScore: 0, completed: false };
  all[scenarioId] = {
    bestScore: Math.max(prev.bestScore, score),
    completed: prev.completed || won,
    lastMissed: lastMissed ?? prev.lastMissed,
  };
  localStorage.setItem(KEY, JSON.stringify(all));
}

/** Level 1 is always open; level N opens once level N-1 is completed (won). */
export function isUnlocked(level: number, scenariosInCategory: { id: string; level: number }[]): boolean {
  if (level <= 1) return true;
  const prev = scenariosInCategory.find((s) => s.level === level - 1);
  return !prev || !!getProgress()[prev.id]?.completed;
}

// Hand-off of the finished chat from the Game screen to the Result screen.
export function saveTranscript(scenarioId: string, history: unknown) {
  sessionStorage.setItem(`transcript-${scenarioId}`, JSON.stringify(history));
}
export function loadTranscript<T>(scenarioId: string): T | null {
  const raw = sessionStorage.getItem(`transcript-${scenarioId}`);
  return raw ? (JSON.parse(raw) as T) : null;
}

function transcriptKey(history: unknown): string {
  return JSON.stringify(history);
}

export function saveCachedResult(scenarioId: string, history: unknown, result: unknown) {
  try {
    sessionStorage.setItem(
      `result-${scenarioId}`,
      JSON.stringify({ key: transcriptKey(history), result })
    );
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

export function loadCachedResult<T>(scenarioId: string, history: unknown): T | null {
  try {
    const raw = sessionStorage.getItem(`result-${scenarioId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { key?: string; result?: T };
    return parsed.key === transcriptKey(history) && parsed.result ? parsed.result : null;
  } catch {
    return null;
  }
}
