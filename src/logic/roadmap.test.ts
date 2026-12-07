import { describe, expect, it } from "vitest";
import { buildRoadmap, currentStep, readingMinutes } from "./roadmap.ts";
import { lessons, quizzes, scenarios, topics } from "../data/index.ts";
import type { Attempt, TopicId } from "../types.ts";

let clock = 0;
const attempt = (itemId: string, topicId: TopicId, kind: Attempt["kind"], correct: boolean, retry?: boolean): Attempt => ({
  itemId,
  topicId,
  kind,
  correct,
  ts: ++clock,
  ...(retry ? { retry } : {}),
});

const build = (attempts: Attempt[] = [], lessonsRead: TopicId[] = []) =>
  buildRoadmap({ topics, lessons, quizzes, scenarios, attempts, lessonsRead });

/** Everything needed to finish a topic. */
function finishTopic(topicId: TopicId): Attempt[] {
  return [
    ...quizzes.filter((q) => q.topicId === topicId).map((q) => attempt(q.id, topicId, "quiz", true)),
    ...scenarios.filter((s) => s.topicId === topicId).map((s) => attempt(s.id, topicId, "scenario", true)),
  ];
}

describe("roadmap", () => {
  it("starts with the first topic's lesson as the current step and everything else ahead", () => {
    const stages = build();
    expect(stages.map((s) => s.status)).toEqual(["current", "later", "later", "later"]);
    expect(stages[0].steps.map((s) => s.status)).toEqual(["current", "upcoming", ...stages[0].steps.slice(2).map(() => "upcoming")]);
    expect(currentStep(stages)?.to).toBe(`/lesson/${topics[0].id}`);
  });

  it("moves current to the quiz once the lesson is read", () => {
    const stages = build([], [topics[0].id]);
    expect(stages[0].steps[0].status).toBe("done");
    expect(currentStep(stages)?.kind).toBe("quiz");
  });

  it("marks the quiz done only when every question was answered, and counts correct ones", () => {
    const topic = topics[0].id;
    const qs = quizzes.filter((q) => q.topicId === topic);
    const partial = build(qs.slice(0, 2).map((q) => attempt(q.id, topic, "quiz", true)), [topic]);
    const quizStep = partial[0].steps[1];
    expect(quizStep.status).toBe("current");
    expect(quizStep.kind === "quiz" && [quizStep.correct, quizStep.answered, quizStep.total]).toEqual([2, 2, qs.length]);

    const all = build(qs.map((q, i) => attempt(q.id, topic, "quiz", i > 0)), [topic]);
    const done = all[0].steps[1];
    expect(done.status).toBe("done");
    expect(done.kind === "quiz" && done.correct).toBe(qs.length - 1);
  });

  it("marks a scenario done only after a correct answer, retries included", () => {
    const s = scenarios[0];
    expect(build([attempt(s.id, s.topicId, "scenario", false)]).flatMap((st) => st.steps).find((x) => x.to.endsWith(s.id))?.status).not.toBe("done");
    const won = build([attempt(s.id, s.topicId, "scenario", false), attempt(s.id, s.topicId, "scenario", true, true)]);
    expect(won.flatMap((st) => st.steps).find((x) => x.to.endsWith(s.id))?.status).toBe("done");
  });

  it("marks a finished topic done and moves current to the next topic", () => {
    const first = topics[0].id;
    const stages = build(finishTopic(first), [first]);
    expect(stages[0].status).toBe("done");
    expect(stages[1].status).toBe("current");
    expect(currentStep(stages)?.to).toBe(`/lesson/${topics[1].id}`);
  });

  it("has no current stage when everything is done", () => {
    const all = topics.flatMap((t) => finishTopic(t.id));
    const stages = build(all, topics.map((t) => t.id));
    expect(stages.every((s) => s.status === "done")).toBe(true);
    expect(currentStep(stages)).toBeUndefined();
  });

  it("estimates reading time in whole minutes", () => {
    expect(readingMinutes(undefined)).toBe(1);
    expect(readingMinutes(lessons[0])).toBeGreaterThanOrEqual(1);
  });
});
