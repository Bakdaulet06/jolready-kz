// Readiness score (see CLAUDE.md). Pure functions only.
// Per module: the last 10 answered attempts (first tries only); scenario / spotViolator weigh 2.
// Overall = average of the module scores.
import type { Attempt } from "../types.ts";

export const READY_THRESHOLD = 75;
export const WINDOW = 10;

/** The attempts that count for a module: first tries only (no retries), the last 10 by time. */
export function countedAttempts(attempts: Attempt[], moduleId: string): Attempt[] {
  return attempts
    .filter((a) => a.moduleId === moduleId && !a.retry)
    .sort((a, b) => a.ts - b.ts)
    .slice(-WINDOW);
}

/** Weighted share of correct counted attempts, 0–100 (rounded). No attempts → 0. */
export function moduleScore(attempts: Attempt[], moduleId: string): number {
  const counted = countedAttempts(attempts, moduleId);
  const total = counted.reduce((sum, a) => sum + a.weight, 0);
  if (total === 0) return 0;
  const correct = counted.reduce((sum, a) => sum + (a.correct ? a.weight : 0), 0);
  return Math.round((correct / total) * 100);
}

/** The module score as it was before `ts` (for "readiness before → after"). */
export function moduleScoreBefore(attempts: Attempt[], moduleId: string, ts: number): number {
  return moduleScore(
    attempts.filter((a) => a.ts < ts),
    moduleId,
  );
}

export function moduleScores(attempts: Attempt[], moduleIds: string[]): Record<string, number> {
  return Object.fromEntries(moduleIds.map((id) => [id, moduleScore(attempts, id)]));
}

/** Average of the module scores, rounded. */
export function overallReadiness(scores: Record<string, number>, moduleIds: string[]): number {
  if (moduleIds.length === 0) return 0;
  return Math.round(moduleIds.reduce((sum, id) => sum + (scores[id] ?? 0), 0) / moduleIds.length);
}

/**
 * Modules to review, the first `n`:
 * 1. modules already started (there is something to review), lowest score first;
 * 2. then modules not started yet;
 * ties always keep course order.
 */
export function reviewNext(scores: Record<string, number>, moduleIds: string[], started: string[], n = 2): string[] {
  const rank = (id: string) => (started.includes(id) ? 0 : 1);
  return moduleIds
    .map((id, order) => ({ id, order }))
    .sort((a, b) => rank(a.id) - rank(b.id) || (scores[a.id] ?? 0) - (scores[b.id] ?? 0) || a.order - b.order)
    .slice(0, n)
    .map((x) => x.id);
}

/** Modules with at least one attempt. */
export function startedModules(attempts: Attempt[], moduleIds: string[]): string[] {
  return moduleIds.filter((id) => attempts.some((a) => a.moduleId === id));
}

/** Wrong answers among the counted attempts. */
export function recentMistakes(attempts: Attempt[], moduleId: string): number {
  return countedAttempts(attempts, moduleId).filter((a) => !a.correct).length;
}

export type Tone = "success" | "warning" | "error" | "neutral";

/** Colour per CLAUDE.md: ≥ 75 success, 50–74 warning, < 50 error; nothing answered yet → neutral. */
export function readinessTone(score: number, hasAttempts = true): Tone {
  if (!hasAttempts) return "neutral";
  if (score >= READY_THRESHOLD) return "success";
  if (score >= 50) return "warning";
  return "error";
}

/**
 * When the latest run through these graded ids started: the earliest of their latest attempts.
 * Used for "readiness before → after" on the lesson-complete screen. undefined = no attempts.
 */
export function runStart(attempts: Attempt[], unitIds: string[]): number | undefined {
  const latest = unitIds
    .map((id) => attempts.filter((a) => a.stepId === id).reduce<number | undefined>((m, a) => (m === undefined || a.ts > m ? a.ts : m), undefined))
    .filter((ts): ts is number => ts !== undefined);
  return latest.length ? Math.min(...latest) : undefined;
}
