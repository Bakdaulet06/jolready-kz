import { describe, expect, it } from "vitest";
import { barTone, overallReadiness, recentMistakes, reviewNext, startedTopics, topicScore, topicScores } from "./readiness.ts";
import type { Attempt, TopicId } from "../types.ts";

const TOPICS: TopicId[] = ["signs", "intersections", "overtaking", "pedestrians"];
let clock = 0;
const at = (topicId: TopicId, kind: Attempt["kind"], correct: boolean, extra: Partial<Attempt> = {}): Attempt => ({
  itemId: `${kind}-${clock}`,
  kind,
  topicId,
  correct,
  ts: ++clock,
  ...extra,
});

describe("readiness", () => {
  it("is 0 everywhere with no attempts", () => {
    const scores = topicScores([], TOPICS);
    expect(Object.values(scores)).toEqual([0, 0, 0, 0]);
    expect(overallReadiness(scores, TOPICS)).toBe(0);
  });

  it("is 100 for a topic with only correct answers", () => {
    expect(topicScore([at("signs", "quiz", true), at("signs", "scenario", true)], "signs")).toBe(100);
  });

  it("weighs scenarios 2 and quiz answers 1", () => {
    // scenario correct (2) + quiz wrong (1) → 2/3
    expect(topicScore([at("signs", "scenario", true), at("signs", "quiz", false)], "signs")).toBe(67);
    // scenario wrong (2) + quiz correct (1) → 1/3
    expect(topicScore([at("signs", "scenario", false), at("signs", "quiz", true)], "signs")).toBe(33);
  });

  it("counts only the last 10 attempts of a topic", () => {
    const old = [at("signs", "quiz", false), at("signs", "quiz", false)];
    const recent = Array.from({ length: 10 }, () => at("signs", "quiz", true));
    expect(topicScore([...old, ...recent], "signs")).toBe(100);
  });

  it("ignores retries", () => {
    const attempts = [at("signs", "scenario", false), at("signs", "scenario", true, { retry: true })];
    expect(topicScore(attempts, "signs")).toBe(0);
    expect(recentMistakes(attempts, "signs")).toBe(1);
  });

  it("averages the 4 topics for the overall score", () => {
    const scores = { signs: 100, intersections: 50, overtaking: 0, pedestrians: 25 };
    expect(overallReadiness(scores, TOPICS)).toBe(44);
  });

  it("lists the weakest started topics first", () => {
    const scores = { signs: 80, intersections: 20, overtaking: 40, pedestrians: 10 };
    expect(reviewNext(scores, TOPICS, TOPICS)).toEqual(["pedestrians", "intersections"]);
  });

  it("breaks ties by roadmap (topic) order", () => {
    const scores = { signs: 50, intersections: 20, overtaking: 50, pedestrians: 20 };
    expect(reviewNext(scores, TOPICS, TOPICS)).toEqual(["intersections", "pedestrians"]);
    // Nothing started at all: everything is 0, so it is pure roadmap order.
    const zero = { signs: 0, intersections: 0, overtaking: 0, pedestrians: 0 };
    expect(reviewNext(zero, TOPICS, [])).toEqual(["signs", "intersections"]);
    // Order follows the list passed in, not the alphabet.
    expect(reviewNext(zero, ["pedestrians", "signs", "overtaking", "intersections"], [])).toEqual(["pedestrians", "signs"]);
  });

  it("puts topics not started yet after started ones, even with a lower score", () => {
    const scores = { signs: 80, intersections: 20, overtaking: 40, pedestrians: 0 };
    expect(reviewNext(scores, TOPICS, ["signs", "intersections", "overtaking"])).toEqual(["intersections", "overtaking"]);
  });

  it("knows which topics are started", () => {
    expect(startedTopics([at("overtaking", "quiz", true)], TOPICS)).toEqual(["overtaking"]);
  });

  it("colours bars like the design", () => {
    expect(barTone(0, false)).toBe("ink");
    expect(barTone(80, true)).toBe("ok");
    expect(barTone(60, true)).toBe("ink");
    expect(barTone(20, true)).toBe("bad");
  });
});
