// localStorage persistence. Every read/write is guarded: bad or missing data falls back to an empty state.
import type { Attempt, Lang, QuizQuestion, Scenario, StoredState, TopicId } from "../types.ts";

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

type DemoContent = { quizzes: QuizQuestion[]; scenarios: Scenario[] };

/**
 * Realistic progress for the demo (replaces any current progress, keeps the language):
 * - Signs ≈ 80%: lesson read, quiz taken twice (latest 4/5), its first scenario solved → stage done.
 * - Intersections ≈ 20%: lesson read, quiz taken twice (latest 2/5), no scenarios yet →
 *   the current step is its first scenario.
 * - Overtaking ≈ 40%: quiz 2/5, lesson not read.
 * - Pedestrians 0%: nothing.
 * Built from the content files, so it keeps working when real content replaces the samples.
 */
export function seedDemoProgress(state: StoredState, content: DemoContent, now = Date.now()): StoredState {
  const plan: [TopicId, Attempt["kind"], number | string, boolean][] = [];
  const quiz = (topic: TopicId, i: number, correct: boolean) => plan.push([topic, "quiz", i, correct]);

  // Signs: run 1 = 3/5, run 2 fixes questions 2, 3, 5 → 8 answers, 6 correct, latest 4/5 → (6 + 2) / 10 = 80%.
  [true, false, true, false, true].forEach((ok, i) => quiz("signs", i, ok));
  [1, 2, 4].forEach((i) => quiz("signs", i, true));
  const signsScenario = content.scenarios.find((s) => s.topicId === "signs");
  if (signsScenario) plan.push(["signs", "scenario", signsScenario.id, true]);

  // Intersections: run 1 = 0/5, run 2 = 2/5 → 2 / 10 = 20%.
  [0, 1, 2, 3, 4].forEach((i) => quiz("intersections", i, false));
  [true, true, false, false, false].forEach((ok, i) => quiz("intersections", i, ok));

  // Overtaking: 2/5 = 40%.
  [true, true, false, false, false].forEach((ok, i) => quiz("overtaking", i, ok));

  const attempts: Attempt[] = [];
  plan.forEach(([topicId, kind, ref, correct], n) => {
    const itemId = typeof ref === "string" ? ref : content.quizzes.filter((q) => q.topicId === topicId)[ref]?.id;
    if (!itemId) return;
    attempts.push({ itemId, kind, topicId, correct, ts: now - (plan.length - n) * 60_000 });
  });

  return { ...state, attempts, lessonsRead: ["signs", "intersections"] };
}
