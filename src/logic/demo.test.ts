// The demo seed must put the app exactly where the demo script starts.
import { describe, expect, it } from "vitest";
import { emptyState, seedDemoProgress } from "./storage.ts";
import { buildRoadmap, currentStep } from "./roadmap.ts";
import { reviewNext, startedTopics, topicScores, overallReadiness } from "./readiness.ts";
import { lessons, quizzes, scenarios, topics } from "../data/index.ts";

const seeded = seedDemoProgress(emptyState("kz"), { quizzes, scenarios }, 1_000_000_000);
const ids = topics.map((t) => t.id);

describe("seedDemoProgress", () => {
  it("gives the planned topic scores and keeps the language", () => {
    expect(topicScores(seeded.attempts, ids)).toEqual({ signs: 80, intersections: 20, overtaking: 40, pedestrians: 0 });
    expect(overallReadiness(topicScores(seeded.attempts, ids), ids)).toBe(35);
    expect(seeded.lang).toBe("kz");
  });

  it("makes Signs done and the Almaty left-turn scenario the current step", () => {
    const stages = buildRoadmap({ topics, lessons, quizzes, scenarios, attempts: seeded.attempts, lessonsRead: seeded.lessonsRead });
    expect(stages.map((s) => s.status)).toEqual(["done", "current", "later", "later"]);
    expect(currentStep(stages)?.to).toBe("/scenario/almaty-abay-dostyk");
  });

  it("shows Intersections as the weakest topic to review", () => {
    const scores = topicScores(seeded.attempts, ids);
    expect(reviewNext(scores, ids, startedTopics(seeded.attempts, ids))[0]).toBe("intersections");
  });

  it("replaces existing progress instead of adding to it", () => {
    const twice = seedDemoProgress(seeded, { quizzes, scenarios });
    expect(twice.attempts).toHaveLength(seeded.attempts.length);
  });
});
