// Readiness score (see CLAUDE.md). Pure functions only.
import type { Attempt, TopicId } from "../types.ts";

export const READY_THRESHOLD = 75;
export const WINDOW = 10;
export const WEIGHT: Record<Attempt["kind"], number> = { quiz: 1, scenario: 2 };

/** The attempts that count for a topic: first tries only (no retries), the last 10 by time. */
export function countedAttempts(attempts: Attempt[], topicId: TopicId): Attempt[] {
  return attempts
    .filter((a) => a.topicId === topicId && !a.retry)
    .sort((a, b) => a.ts - b.ts)
    .slice(-WINDOW);
}

/** Weighted share of correct counted attempts, 0–100 (rounded). No attempts → 0. */
export function topicScore(attempts: Attempt[], topicId: TopicId): number {
  const counted = countedAttempts(attempts, topicId);
  const total = counted.reduce((sum, a) => sum + WEIGHT[a.kind], 0);
  if (total === 0) return 0;
  const correct = counted.reduce((sum, a) => sum + (a.correct ? WEIGHT[a.kind] : 0), 0);
  return Math.round((correct / total) * 100);
}

export function topicScores(attempts: Attempt[], topicIds: TopicId[]): Record<TopicId, number> {
  return Object.fromEntries(topicIds.map((id) => [id, topicScore(attempts, id)])) as Record<TopicId, number>;
}

/** Average of the topic scores, rounded. */
export function overallReadiness(scores: Record<TopicId, number>, topicIds: TopicId[]): number {
  if (topicIds.length === 0) return 0;
  return Math.round(topicIds.reduce((sum, id) => sum + scores[id], 0) / topicIds.length);
}

/**
 * Topics to review, the first `n`:
 * 1. topics already started (there is something to review), lowest score first;
 * 2. then topics not started yet;
 * ties always keep roadmap (topic) order.
 */
export function reviewNext(scores: Record<TopicId, number>, topicIds: TopicId[], started: TopicId[], n = 2): TopicId[] {
  const rank = (id: TopicId) => (started.includes(id) ? 0 : 1);
  return topicIds
    .map((id, order) => ({ id, order }))
    .sort((a, b) => rank(a.id) - rank(b.id) || scores[a.id] - scores[b.id] || a.order - b.order)
    .slice(0, n)
    .map((x) => x.id);
}

/** Topics with at least one attempt. */
export function startedTopics(attempts: Attempt[], topicIds: TopicId[]): TopicId[] {
  return topicIds.filter((id) => attempts.some((a) => a.topicId === id));
}

/** Wrong answers among the counted attempts, for the "Повторить" hint. */
export function recentMistakes(attempts: Attempt[], topicId: TopicId): number {
  return countedAttempts(attempts, topicId).filter((a) => !a.correct).length;
}

/** Bar colour per the design: green when ready, red when weak, neutral otherwise or with no attempts. */
export function barTone(score: number, hasAttempts: boolean): "ok" | "bad" | "ink" {
  if (!hasAttempts) return "ink";
  if (score >= READY_THRESHOLD) return "ok";
  if (score < 50) return "bad";
  return "ink";
}
