// Progress lives in the browser (localStorage). No login, no database.

const KEY = "skillquest-progress";
type Progress = Record<string, { bestScore: number; completed: boolean }>; // keyed by scenario id

export function getProgress(): Progress {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}

export function saveResult(scenarioId: string, score: number, won: boolean) {
  const all = getProgress();
  const prev = all[scenarioId] ?? { bestScore: 0, completed: false };
  all[scenarioId] = { bestScore: Math.max(prev.bestScore, score), completed: prev.completed || won };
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
