// Same rules as backend/scoring.py and backend/main.py, so the player gets the answer before anything is sent.

export const MAX_MESSAGE_LENGTH = 1000;

// Unicode calls these letters or symbols, but they draw nothing.
const BLANK_LETTERS = /[\u115f\u1160\u2800\u3164\uffa0]/g;

/** False for empty text and for text made only of spaces or invisible characters such as U+200B. */
export function hasVisibleText(text: string): boolean {
  return /[\p{L}\p{N}\p{P}\p{S}]/u.test(text.replace(BLANK_LETTERS, ""));
}
