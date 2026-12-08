// localStorage persistence. Every read/write is guarded: bad or missing data falls back to an empty state.
import type { Attempt, Course, Lang, Step, StepProgress, StoredState } from "../types.ts";
import { stepWeight } from "./progress.ts";

export const STORAGE_KEY = "jolready:v2";
/** The v1 app's key: only the language is carried over. */
export const V1_KEY = "jolready:v1";

const LANGS: Lang[] = ["ru", "kz"];

export function emptyState(lang: Lang = "ru"): StoredState {
  return { lang, steps: {}, attempts: [] };
}

function isAttempt(v: unknown): v is Attempt {
  const a = v as Attempt;
  return (
    !!a &&
    typeof a.stepId === "string" &&
    typeof a.moduleId === "string" &&
    (a.weight === 1 || a.weight === 2) &&
    typeof a.correct === "boolean" &&
    typeof a.ts === "number" &&
    (a.retry === undefined || typeof a.retry === "boolean")
  );
}

function isStepProgress(v: unknown): v is StepProgress {
  const p = v as StepProgress;
  return !!p && typeof p.done === "boolean" && (p.correct === null || typeof p.correct === "boolean") && typeof p.ts === "number";
}

const langOf = (data: { lang?: unknown } | null): Lang => (data && LANGS.includes(data.lang as Lang) ? (data.lang as Lang) : "ru");

/** Turns whatever is in storage into a valid state. Never throws. */
export function parseState(raw: string | null): StoredState {
  if (!raw) return emptyState();
  try {
    const data = JSON.parse(raw) as Partial<StoredState> | null;
    const attempts = Array.isArray(data?.attempts) ? data.attempts.filter(isAttempt) : [];
    const steps: Record<string, StepProgress> = {};
    if (data?.steps && typeof data.steps === "object") {
      for (const [id, p] of Object.entries(data.steps)) if (isStepProgress(p)) steps[id] = p;
    }
    return { lang: langOf(data), steps, attempts };
  } catch {
    return emptyState();
  }
}

/** Language from a v1 save, if there is one. */
function v1Lang(): Lang | undefined {
  const raw = localStorage.getItem(V1_KEY);
  if (!raw) return undefined;
  try {
    return langOf(JSON.parse(raw) as { lang?: unknown } | null);
  } catch {
    return undefined;
  }
}

export function loadState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return parseState(raw);
    return emptyState(v1Lang());
  } catch {
    return emptyState();
  }
}

/** Reference items opened lately (reference home "Недавно открытые"). Not progress: reset keeps it. */
export const RECENT_KEY = "jolready:v2:recent";

export function loadRecent(): string[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function saveRecent(ids: string[]): void {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(ids));
  } catch {
    // Storage blocked: the list just won't persist.
  }
}

export function saveState(state: StoredState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked (private mode): progress just won't persist.
  }
}

/** Clears all progress but keeps the chosen language. */
export function resetProgress(state: StoredState): StoredState {
  return { ...state, steps: {}, attempts: [] };
}

/**
 * The demo-script starting point (replaces any progress, keeps the language), built by position so it
 * keeps working when real content replaces the samples:
 * - module 1: every lesson done and its test answered 10/10 → passed;
 * - module 2: lesson 1 done (its first true/false and its first road-scene step wrong), lesson 2 steps 1–4
 *   done and right → the current step is lesson 2, step 5.
 * With the sample course: module 1 = 100 %, module 2 = 8/11 = 73 %, overall (100 + 73 + 0 + 0) / 4 ≈ 43 %.
 * Lesson 2.2 then done with only step 5 wrong (demo script) → module 2 = 83 %, overall ≈ 46 %: readiness goes up.
 */
export function seedDemoProgress(state: StoredState, course: Course, now = Date.now()): StoredState {
  const plan: { step: Step; moduleId: string; correct: boolean | null }[] = [];
  const [m1, m2] = course.modules;

  const answerAll = (steps: Step[], moduleId: string, isWrong: (s: Step) => boolean = () => false) =>
    steps.forEach((step) => plan.push({ step, moduleId, correct: step.type === "theory" ? null : !isWrong(step) }));

  /** Marks the first step matching `pick` wrong. */
  const firstOf = (steps: Step[], pick: (s: Step) => boolean) => steps.find(pick);

  if (m1) {
    m1.lessons.forEach((l) => answerAll(l.steps, m1.id));
    answerAll(m1.test, m1.id);
  }
  if (m2) {
    const [l1, l2] = m2.lessons;
    if (l1) {
      const wrongQuick = firstOf(l1.steps, (s) => s.type === "truefalse");
      const wrongScene = firstOf(l1.steps, (s) => s.type === "scenario" || s.type === "spotViolator");
      answerAll(l1.steps, m2.id, (s) => s === wrongQuick || s === wrongScene);
    }
    if (l2) answerAll(l2.steps.slice(0, 4), m2.id);
  }

  const steps: Record<string, StepProgress> = {};
  const attempts: Attempt[] = [];
  plan.forEach(({ step, moduleId, correct }, n) => {
    const ts = now - (plan.length - n) * 60_000;
    steps[step.id] = { done: true, correct, ts };
    if (correct === null) return;
    if (step.type === "finalRound") {
      step.questions.forEach((q) => {
        steps[q.id] = { done: true, correct, ts };
        attempts.push({ stepId: q.id, moduleId, weight: 1, correct, ts });
      });
      return;
    }
    attempts.push({ stepId: step.id, moduleId, weight: stepWeight(step), correct, ts });
  });

  return { ...state, steps, attempts };
}
