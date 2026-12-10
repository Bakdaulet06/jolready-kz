// Almaty evaluation (CLAUDE.md "Evaluation"): pre-test → training → post-test → results → SUS → export.
// Pure functions; the provider stores the results under `almaty` in progress storage.
import type {
  AlmatyAnswer,
  AlmatyCategory,
  AlmatyProgress,
  AlmatyScenario,
  AssessmentPhase,
  Profile,
  SusResult,
  TrainerSession,
} from "../types.ts";
import { ALMATY_CATEGORIES, buildSession, summarize, type TrainerSummary } from "./trainer.ts";

/** Version tag of the export file; the team report (build item 5) imports this format. */
export const EXPORT_SCHEMA = "jolready-almaty-eval/1";

/** A test: every situation of its set (pre = A, post = B), timer always on, order shuffled per participant. */
export function buildAssessment(scenarios: AlmatyScenario[], phase: AssessmentPhase, participantId: string, now?: number): TrainerSession {
  return buildSession({
    scenarios,
    hotspots: [],
    set: { kind: "assessment", phase },
    count: 0,
    timer: true,
    attempts: [],
    sessions: [],
    id: `${phase}-${participantId}`,
    now,
  });
}

/** Where the participant is: profile → pre-test → training → post-test → done. */
export type Stage = "profile" | "pre" | "train" | "post" | "done";

/** A finished training session with answers, started after the pre-test ended. */
export function trainedAfterPre(almaty: AlmatyProgress): boolean {
  const end = almaty.assessments.pre?.finishedAt;
  if (end === undefined) return false;
  return almaty.sessions.some((s) => s.finishedAt !== undefined && s.answers.length > 0 && s.startedAt >= end);
}

export function assessmentStage(almaty: AlmatyProgress): Stage {
  const { profile, assessments } = almaty;
  // The profile is saved when the pre-test starts, so "profile" also covers "not started yet".
  if (!profile || !assessments.pre) return "profile";
  if (assessments.pre.finishedAt === undefined) return "pre";
  if (!trainedAfterPre(almaty)) return "train";
  if (assessments.post?.finishedAt === undefined) return "post";
  return "done";
}

/** Each test is taken once: it can start (or continue) only at its own stage. */
export const canRun = (almaty: AlmatyProgress, phase: AssessmentPhase) => {
  const stage = assessmentStage(almaty);
  return phase === "pre" ? stage === "profile" || stage === "pre" : stage === "post";
};

export type ProfileAnswers = Pick<Profile, "experience" | "age" | "mode">;

/**
 * Starts a test (a test already there is kept: it continues). The pre-test saves the profile with a new
 * anonymous participant id; the post-test needs one already.
 */
export function withAssessmentStarted(
  almaty: AlmatyProgress,
  input: { phase: AssessmentPhase; scenarios: AlmatyScenario[]; profile?: ProfileAnswers; newId: string; now: number },
): AlmatyProgress {
  const { phase, scenarios, profile, newId, now } = input;
  if (almaty.assessments[phase] || !canRun(almaty, phase)) return almaty;
  const current = almaty.profile ?? (profile ? { participantId: newId, ...profile, ts: now } : undefined);
  if (!current) return almaty;
  return {
    ...almaty,
    profile: current,
    assessments: { ...almaty.assessments, [phase]: buildAssessment(scenarios, phase, current.participantId, now) },
  };
}

/** Saves the survey (only a complete one: 10 answers 1–5). */
export function withSus(almaty: AlmatyProgress, answers: number[], comment: string, now: number): AlmatyProgress {
  const score = susScore(answers);
  if (score === null) return almaty;
  const text = comment.trim();
  return { ...almaty, sus: { answers, score, ...(text ? { comment: text } : {}), ts: now } };
}

/** Adds an answer to an open test (ignored when it is finished or full). Closes it with the last answer. */
export function withAssessmentAnswer(almaty: AlmatyProgress, phase: AssessmentPhase, answer: AlmatyAnswer): AlmatyProgress {
  const test = almaty.assessments[phase];
  if (!test || test.finishedAt !== undefined || test.answers.length >= test.scenarioIds.length) return almaty;
  const answers = [...test.answers, answer];
  const done = answers.length === test.scenarioIds.length;
  return {
    ...almaty,
    assessments: { ...almaty.assessments, [phase]: { ...test, answers, ...(done ? { finishedAt: answer.ts } : {}) } },
  };
}

export type CategoryCompare = { category: AlmatyCategory; before: number | null; after: number | null };

export type Comparison = {
  pre?: TrainerSummary;
  post?: TrainerSummary;
  /** Share of right answers, 0–100. */
  scoreBefore: number | null;
  scoreAfter: number | null;
  categories: CategoryCompare[];
};

const pct = (s: TrainerSummary | undefined) => (s && s.total ? Math.round((s.correct / s.total) * 100) : null);

/** Before / after from the two tests (either may be missing or unfinished: it is compared as far as it went). */
export function compare(pre?: TrainerSession, post?: TrainerSession): Comparison {
  const a = pre ? summarize(pre) : undefined;
  const b = post ? summarize(post) : undefined;
  const byCat = (s: TrainerSummary | undefined, c: AlmatyCategory) => s?.categories.find((x) => x.category === c)?.pct ?? null;
  return {
    pre: a,
    post: b,
    scoreBefore: pct(a),
    scoreAfter: pct(b),
    categories: ALMATY_CATEGORIES.map((category) => ({ category, before: byCat(a, category), after: byCat(b, category) })).filter(
      (c) => c.before !== null || c.after !== null,
    ),
  };
}

export const SUS_LENGTH = 10;

/**
 * System Usability Scale, 0–100: odd items (positive) count x − 1, even items (negative) 5 − x; sum × 2.5.
 * Returns null unless there are exactly 10 answers, each 1–5.
 */
export function susScore(answers: number[]): number | null {
  if (answers.length !== SUS_LENGTH || !answers.every((x) => Number.isInteger(x) && x >= 1 && x <= 5)) return null;
  const sum = answers.reduce((s, x, i) => s + (i % 2 === 0 ? x - 1 : 5 - x), 0);
  return sum * 2.5;
}

export type ExportFile = {
  schema: typeof EXPORT_SCHEMA;
  exportedAt: number;
  participantId: string | null;
  profile: Profile | null;
  assessments: { pre: TrainerSession | null; post: TrainerSession | null };
  training: TrainerSession[];
  sus: SusResult | null;
};

/** Everything this device knows about the participant (the JSON export). */
export function exportRecord(almaty: AlmatyProgress, exportedAt: number): ExportFile {
  return {
    schema: EXPORT_SCHEMA,
    exportedAt,
    participantId: almaty.profile?.participantId ?? null,
    profile: almaty.profile ?? null,
    assessments: { pre: almaty.assessments.pre ?? null, post: almaty.assessments.post ?? null },
    training: almaty.sessions,
    sus: almaty.sus ?? null,
  };
}

export const CSV_COLUMNS = ["participantId", "phase", "scenarioId", "category", "action", "correct", "reactionMs", "timedOut", "ts"] as const;

/** One CSV field: quoted when it holds a comma, quote or line break (quotes doubled). */
export function csvField(v: string | number | boolean | null | undefined): string {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** The CSV export: one row per answer — pre-test, post-test, then training (phase "train"). */
export function toCsv(almaty: AlmatyProgress): string {
  const pid = almaty.profile?.participantId ?? "";
  const rows: (string | number | boolean | null)[][] = [];
  const add = (phase: string, answers: AlmatyAnswer[]) =>
    answers.forEach((a) => rows.push([pid, phase, a.scenarioId, a.category, a.action, a.correct, a.reactionMs, a.timedOut, a.ts]));
  add("pre", almaty.assessments.pre?.answers ?? []);
  add("post", almaty.assessments.post?.answers ?? []);
  almaty.sessions.forEach((s) => add("train", s.answers));
  return [CSV_COLUMNS.join(","), ...rows.map((r) => r.map(csvField).join(","))].join("\r\n") + "\r\n";
}

/** File name for a download: "jolready-almaty-<first 8 of the id>-<yyyy-mm-dd>.<ext>". */
export function exportFileName(almaty: AlmatyProgress, ext: "json" | "csv", at: number): string {
  const id = (almaty.profile?.participantId ?? "anon").slice(0, 8);
  return `jolready-almaty-${id}-${new Date(at).toISOString().slice(0, 10)}.${ext}`;
}
