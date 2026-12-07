// localStorage persistence. Every read/write is guarded: bad or missing data falls back to an empty state.
import type { Attempt, Lang, StoredState, TopicId } from "../types.ts";

export const STORAGE_KEY = "jolready:v1";

const LANGS: Lang[] = ["ru", "kz"];
const TOPICS: TopicId[] = ["signs", "intersections", "overtaking", "pedestrians"];

export function emptyState(lang: Lang = "ru"): StoredState {
  return { attempts: [], lessonsRead: [], lang };
}

function isAttempt(v: unknown): v is Attempt {
  const a = v as Attempt;
  return (
    !!a &&
    typeof a.itemId === "string" &&
    (a.kind === "quiz" || a.kind === "scenario") &&
    TOPICS.includes(a.topicId) &&
    typeof a.correct === "boolean" &&
    typeof a.ts === "number" &&
    (a.retry === undefined || typeof a.retry === "boolean")
  );
}

/** Turns whatever is in storage into a valid state. Never throws. Older saves without lessonsRead still load. */
export function parseState(raw: string | null): StoredState {
  if (!raw) return emptyState();
  try {
    const data = JSON.parse(raw) as Partial<StoredState> | null;
    const lang = data && LANGS.includes(data.lang as Lang) ? (data.lang as Lang) : "ru";
    const attempts = Array.isArray(data?.attempts) ? data.attempts.filter(isAttempt) : [];
    const lessonsRead = Array.isArray(data?.lessonsRead)
      ? [...new Set(data.lessonsRead.filter((t): t is TopicId => TOPICS.includes(t)))]
      : [];
    return { attempts, lessonsRead, lang };
  } catch {
    return emptyState();
  }
}

export function loadState(): StoredState {
  try {
    return parseState(localStorage.getItem(STORAGE_KEY));
  } catch {
    return emptyState();
  }
}

export function saveState(state: StoredState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked (private mode): progress just won't persist.
  }
}

/** Clears all progress (attempts and lessons read) but keeps the chosen language. */
export function resetProgress(state: StoredState): StoredState {
  return { ...state, attempts: [], lessonsRead: [] };
}
