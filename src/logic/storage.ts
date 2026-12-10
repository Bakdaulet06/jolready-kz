// localStorage persistence. Every read/write is guarded: bad or missing data falls back to an empty state.
import type {
  Action,
  AlmatyAnswer,
  AlmatyCategory,
  AlmatyProgress,
  AssessmentPhase,
  Attempt,
  Course,
  Lang,
  Profile,
  Step,
  StepProgress,
  StoredState,
  SusResult,
  TrainerSession,
  TrainerSet,
} from "../types.ts";
import { stepWeight } from "./progress.ts";

export const STORAGE_KEY = "jolready:v2";
/** The v1 app's key: only the language is carried over. */
export const V1_KEY = "jolready:v1";

const LANGS: Lang[] = ["ru", "kz"];

export function emptyState(lang: Lang = "ru"): StoredState {
  return { lang, steps: {}, attempts: [], almaty: emptyAlmaty() };
}

export const emptyAlmaty = (): AlmatyProgress => ({ sessions: [], assessments: {} });

/** Older training sessions are dropped beyond this many. */
export const MAX_SESSIONS = 50;

const CATEGORIES: AlmatyCategory[] = ["maneuvers", "brtOneWay", "scooters2026", "intersections"];
const ACTIONS: Action[] = ["brake", "yield", "changeLane", "proceed", "stop", "wait"];
const PHASES: AssessmentPhase[] = ["pre", "post"];

function isAlmatyAnswer(v: unknown): v is AlmatyAnswer {
  const a = v as AlmatyAnswer;
  return (
    !!a &&
    typeof a.scenarioId === "string" &&
    CATEGORIES.includes(a.category) &&
    (a.action === null || ACTIONS.includes(a.action)) &&
    typeof a.correct === "boolean" &&
    typeof a.reactionMs === "number" &&
    typeof a.timedOut === "boolean" &&
    typeof a.ts === "number"
  );
}

function isTrainerSet(v: unknown): v is TrainerSet {
  const s = v as TrainerSet;
  if (!s || typeof s !== "object") return false;
  switch (s.kind) {
    case "all":
    case "weak":
      return true;
    case "zone":
      return typeof s.hotspotId === "string";
    case "category":
      return CATEGORIES.includes(s.category);
    case "mistakes":
      return typeof s.fromSession === "string";
    case "assessment":
      return PHASES.includes(s.phase);
    default:
      return false;
  }
}

function parseSession(v: unknown): TrainerSession | null {
  const s = v as TrainerSession;
  if (
    !s ||
    typeof s.id !== "string" ||
    !isTrainerSet(s.set) ||
    !Array.isArray(s.scenarioIds) ||
    !s.scenarioIds.every((id) => typeof id === "string") ||
    typeof s.timer !== "boolean" ||
    !Array.isArray(s.answers) ||
    typeof s.startedAt !== "number" ||
    (s.finishedAt !== undefined && typeof s.finishedAt !== "number")
  )
    return null;
  return { ...s, answers: s.answers.filter(isAlmatyAnswer) };
}

const PROFILE_VALUES = {
  experience: ["none", "lt2", "gt2"],
  age: ["18-24", "25-34", "35-49", "50+"],
  mode: ["car", "scooter", "walk"],
} as const;

function parseProfile(v: unknown): Profile | undefined {
  const p = v as Profile;
  const ok =
    !!p &&
    typeof p.participantId === "string" &&
    p.participantId.length > 0 &&
    (PROFILE_VALUES.experience as readonly string[]).includes(p.experience) &&
    (PROFILE_VALUES.age as readonly string[]).includes(p.age) &&
    (PROFILE_VALUES.mode as readonly string[]).includes(p.mode) &&
    typeof p.ts === "number";
  return ok ? { participantId: p.participantId, experience: p.experience, age: p.age, mode: p.mode, ts: p.ts } : undefined;
}

function parseSus(v: unknown): SusResult | undefined {
  const s = v as SusResult;
  const ok =
    !!s &&
    Array.isArray(s.answers) &&
    s.answers.length === 10 &&
    s.answers.every((a) => Number.isInteger(a) && a >= 1 && a <= 5) &&
    typeof s.score === "number" &&
    typeof s.ts === "number" &&
    (s.comment === undefined || typeof s.comment === "string");
  return ok ? s : undefined;
}

/** Safe parse of Almaty progress (also used to read imported export files in the team report). */
export function parseAlmaty(v: unknown): AlmatyProgress {
  const data = v as Partial<AlmatyProgress> | null | undefined;
  const sessions = Array.isArray(data?.sessions)
    ? data.sessions.map(parseSession).filter((s): s is TrainerSession => s !== null)
    : [];
  const assessments: AlmatyProgress["assessments"] = {};
  for (const phase of PHASES) {
    const s = parseSession(data?.assessments?.[phase]);
    if (s && s.set.kind === "assessment" && s.set.phase === phase) assessments[phase] = s;
  }
  const result: AlmatyProgress = { sessions: sessions.slice(-MAX_SESSIONS), assessments };
  const profile = parseProfile(data?.profile);
  if (profile) result.profile = profile;
  const sus = parseSus(data?.sus);
  if (sus) result.sus = sus;
  return result;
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
    return { lang: langOf(data), steps, attempts, almaty: parseAlmaty(data?.almaty) };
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

/** Clears all progress (lessons and the Almaty section) but keeps the chosen language. */
export function resetProgress(state: StoredState): StoredState {
  return { ...state, steps: {}, attempts: [], almaty: emptyAlmaty() };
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
