import { describe, expect, it } from "vitest";
import { barTone, overallReadiness, recentMistakes, reviewNext, topicScore, topicScores } from "./readiness.ts";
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

  it("lists the weakest topics first, ties in topic order", () => {
    const scores = { signs: 80, intersections: 20, overtaking: 40, pedestrians: 20 };
    expect(reviewNext(scores, TOPICS)).toEqual(["intersections", "pedestrians"]);
  });

  it("colours bars like the design", () => {
    expect(barTone(0, false)).toBe("ink");
    expect(barTone(80, true)).toBe("ok");
    expect(barTone(60, true)).toBe("ink");
    expect(barTone(20, true)).toBe("bad");
  });
});
