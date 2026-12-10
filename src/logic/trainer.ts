// Almaty trainer (CLAUDE.md "Trainer logic"): building a session, recording answers, the summary.
// Pure functions; the provider keeps the sessions in storage.
import type {
  Action,
  AlmatyAnswer,
  AlmatyCategory,
  AlmatyProgress,
  AlmatyScenario,
  Attempt,
  Hotspot,
  TrainerSession,
  TrainerSet,
} from "../types.ts";
import { moduleScore } from "./readiness.ts";
import { shuffleStable } from "./shuffle.ts";
import { MAX_SESSIONS } from "./storage.ts";

export const ALMATY_CATEGORIES: AlmatyCategory[] = ["maneuvers", "brtOneWay", "scooters2026", "intersections"];

/** Session sizes offered on the start screen. */
export const SESSION_SIZES = [5, 10] as const;

/** The timer turns red for the last seconds. */
export const URGENT_MS = 3000;

/**
 * Almaty answers feed the same readiness engine as lessons, one "module" per category.
 * Course readiness only averages the course's own module ids, so these never change it.
 */
export const categoryUnit = (category: AlmatyCategory) => `almaty:${category}`;

/**
 * Situations used for training: everything except assessment set B, so the post-test stays unseen
 * (decision for build item 3; set A is also the pre-test, which the learner has already seen).
 */
export const trainingPool = (scenarios: AlmatyScenario[]) => scenarios.filter((s) => s.set !== "B");

/** Hotspots that have at least one training situation ("Моя зона" options). */
export const trainableHotspots = (hotspots: Hotspot[], scenarios: AlmatyScenario[]) => {
  const pool = new Set(trainingPool(scenarios).map((s) => s.id));
  return hotspots.filter((h) => h.scenarioIds.some((id) => pool.has(id)));
};

/** Categories, weakest first: those with answers by score (lowest first), then those not tried yet. */
export function weakCategories(attempts: Attempt[]): AlmatyCategory[] {
  const tried = ALMATY_CATEGORIES.filter((c) => attempts.some((a) => a.moduleId === categoryUnit(c) && !a.retry));
  const fresh = ALMATY_CATEGORIES.filter((c) => !tried.includes(c));
  const score = (c: AlmatyCategory) => moduleScore(attempts, categoryUnit(c));
  return [...[...tried].sort((a, b) => score(a) - score(b)), ...fresh];
}

export type BuildInput = {
  scenarios: AlmatyScenario[];
  hotspots: Hotspot[];
  set: TrainerSet;
  count: number;
  timer: boolean;
  attempts: Attempt[];
  sessions: TrainerSession[];
  id: string;
  /** Start time; default = now. */
  now?: number;
};

/** The situations a set offers, in play order (before cutting to the session size). */
export function setScenarios(input: Omit<BuildInput, "count" | "timer" | "now">): AlmatyScenario[] {
  const { scenarios, hotspots, set, attempts, sessions, id } = input;
  const pool = trainingPool(scenarios);
  const shuffle = (list: AlmatyScenario[], salt = "") => shuffleStable(list, `${id}${salt}`);
  switch (set.kind) {
    case "all":
      return shuffle(pool);
    case "category":
      return shuffle(pool.filter((s) => s.category === set.category));
    case "zone": {
      const ids = hotspots.find((h) => h.id === set.hotspotId)?.scenarioIds ?? [];
      return shuffle(pool.filter((s) => ids.includes(s.id)));
    }
    case "weak": {
      const anyTried = attempts.some((a) => a.moduleId.startsWith("almaty:"));
      if (!anyTried) return shuffle(pool);
      return weakCategories(attempts).flatMap((c) => shuffle(pool.filter((s) => s.category === c), c));
    }
    case "assessment":
      // Evaluation forms: pre-test = set A, post-test = set B (the training pool never has B).
      return shuffle(scenarios.filter((s) => s.set === (set.phase === "pre" ? "A" : "B")));
    case "mistakes": {
      // The wrong ones of that session, in the order they came up.
      const from = sessions.find((s) => s.id === set.fromSession);
      const wrong = [...new Set(from?.answers.filter((a) => !a.correct).map((a) => a.scenarioId) ?? [])];
      return wrong.map((sid) => scenarios.find((s) => s.id === sid)).filter((s): s is AlmatyScenario => !!s);
    }
  }
}

/** A new session; `count` is cut to what the set has (mistakes and assessments: all of them). */
export function buildSession(input: BuildInput): TrainerSession {
  const list = setScenarios(input);
  const whole = input.set.kind === "mistakes" || input.set.kind === "assessment";
  const take = whole ? list.length : Math.min(input.count, list.length);
  return {
    id: input.id,
    set: input.set,
    scenarioIds: list.slice(0, take).map((s) => s.id),
    timer: input.timer,
    answers: [],
    startedAt: input.now ?? Date.now(),
  };
}

/** A random session id (falls back to the time where crypto.randomUUID isn't available). */
export const newSessionId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `s-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

/** The session being played: the latest one, if it isn't finished. */
export function currentSession(almaty: AlmatyProgress): TrainerSession | undefined {
  const last = almaty.sessions[almaty.sessions.length - 1];
  return last && last.finishedAt === undefined ? last : undefined;
}

const closeOpen = (sessions: TrainerSession[], now: number) =>
  sessions.map((s) => (s.finishedAt === undefined ? { ...s, finishedAt: now } : s));

/** Adds a new session (closing any unfinished one), keeping at most MAX_SESSIONS. */
export function withSessionStarted(almaty: AlmatyProgress, session: TrainerSession, now: number): AlmatyProgress {
  return { ...almaty, sessions: [...closeOpen(almaty.sessions, now), session].slice(-MAX_SESSIONS) };
}

/** Adds an answer to the current session (ignored when there is none, or it is already full). */
export function withAnswer(almaty: AlmatyProgress, answer: AlmatyAnswer): AlmatyProgress {
  const current = currentSession(almaty);
  if (!current || current.answers.length >= current.scenarioIds.length) return almaty;
  return {
    ...almaty,
    sessions: almaty.sessions.map((s) => (s === current ? { ...s, answers: [...s.answers, answer] } : s)),
  };
}

/** Closes the open session, or only session `id` when given (and still open). */
export const withFinished = (almaty: AlmatyProgress, now: number, id?: string): AlmatyProgress => ({
  ...almaty,
  sessions: id
    ? almaty.sessions.map((s) => (s.id === id && s.finishedAt === undefined ? { ...s, finishedAt: now } : s))
    : closeOpen(almaty.sessions, now),
});

/** Index of the next situation to show (= number answered); equals the length when all are answered. */
export const nextIndex = (session: TrainerSession) => session.answers.length;

/** Record a decision. `action: null` = the timer ran out: wrong, `timedOut: true`. */
export function makeAnswer(scenario: AlmatyScenario, action: Action | null, reactionMs: number, ts: number): AlmatyAnswer {
  return {
    scenarioId: scenario.id,
    category: scenario.category,
    action,
    correct: action !== null && action === scenario.correct,
    reactionMs: Math.max(0, Math.round(reactionMs)),
    timedOut: action === null,
    ts,
  };
}

/** The readiness attempt for an answer (scenes weigh 2, like lesson scenarios). */
export const answerAttempt = (a: AlmatyAnswer): Attempt => ({
  stepId: a.scenarioId,
  moduleId: categoryUnit(a.category),
  weight: 2,
  correct: a.correct,
  ts: a.ts,
});

export type TimerPhase = "normal" | "urgent" | "timeout";

export const timerPhase = (remainingMs: number): TimerPhase =>
  remainingMs <= 0 ? "timeout" : remainingMs <= URGENT_MS ? "urgent" : "normal";

export type CategoryResult = { category: AlmatyCategory; correct: number; total: number; pct: number };

export type TrainerSummary = {
  correct: number;
  total: number;
  /** Mean reaction time (ms): correct answers only / all answers. null = none to average. */
  avgReactionCorrect: number | null;
  avgReactionAll: number | null;
  /** Only categories that came up, in the fixed category order. */
  categories: CategoryResult[];
  /** Wrong answers with their place in the session (1-based). */
  mistakes: { n: number; answer: AlmatyAnswer }[];
};

const mean = (xs: number[]) => (xs.length ? Math.round(xs.reduce((s, x) => s + x, 0) / xs.length) : null);

export function summarize(session: TrainerSession): TrainerSummary {
  const { answers } = session;
  const categories = ALMATY_CATEGORIES.flatMap((category) => {
    const mine = answers.filter((a) => a.category === category);
    if (!mine.length) return [];
    const correct = mine.filter((a) => a.correct).length;
    return [{ category, correct, total: mine.length, pct: Math.round((correct / mine.length) * 100) }];
  });
  return {
    correct: answers.filter((a) => a.correct).length,
    total: answers.length,
    avgReactionCorrect: mean(answers.filter((a) => a.correct).map((a) => a.reactionMs)),
    avgReactionAll: mean(answers.map((a) => a.reactionMs)),
    categories,
    mistakes: answers.flatMap((answer, i) => (answer.correct ? [] : [{ n: i + 1, answer }])),
  };
}

/** "2,4" — seconds with one decimal and a comma (design: «Реакция: 2,4 сек»). */
export const formatSeconds = (ms: number) => (Math.max(0, ms) / 1000).toFixed(1).replace(".", ",");

/** "05.4" — the countdown clock (design: «05.4 с»). */
export const formatClock = (ms: number) => (Math.max(0, ms) / 1000).toFixed(1).padStart(4, "0");
