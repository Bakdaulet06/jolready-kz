// The demo seed must put the app exactly where the demo script starts.
import { describe, expect, it } from "vitest";
import { emptyState, seedDemoProgress } from "./storage.ts";
import { currentStep, testResult, lessonDone } from "./progress.ts";
import { moduleScores, overallReadiness } from "./readiness.ts";
import { course } from "../data/index.ts";

const seeded = seedDemoProgress(emptyState("kz"), course, 1_000_000_000);
const ids = course.modules.map((m) => m.id);

describe("seedDemoProgress", () => {
  it("gives readiness ≈ 43 % and keeps the language", () => {
    const scores = moduleScores(seeded.attempts, ids);
    expect(scores).toEqual({ "1": 100, "2": 73, "3": 0, "4": 0 });
    expect(overallReadiness(scores, ids)).toBe(43);
    expect(seeded.lang).toBe("kz");
  });

  it("makes step 2.2.5 the current step", () => {
    const ref = currentStep(course, seeded.steps);
    expect(ref?.step.id).toBe("2.2.5");
    expect(ref?.lesson?.id).toBe("2.2");
  });

  it("finishes module 1 (test passed) and lesson 2.1", () => {
    const [m1, m2] = course.modules;
    expect(m1.lessons.every((l) => lessonDone(l, seeded.steps))).toBe(true);
    expect(testResult(m1, seeded.steps)).toMatchObject({ correct: 10, total: 10, passed: true });
    expect(lessonDone(m2.lessons[0], seeded.steps)).toBe(true);
  });

  it("raises readiness when lesson 2.2 is finished with only 2.2.5 wrong (demo script step 3)", () => {
    const rest = course.modules[1].lessons[1].steps.slice(4);
    let ts = 2_000_000_000;
    const after = [...seeded.attempts];
    for (const step of rest) {
      const ids = step.type === "finalRound" ? step.questions.map((q) => q.id) : [step.id];
      const weight = step.type === "scenario" || step.type === "spotViolator" ? 2 : 1;
      for (const id of ids) after.push({ stepId: id, moduleId: "2", weight: step.type === "finalRound" ? 1 : weight, correct: step.id !== "2.2.5", ts: ts++ });
    }
    const before = overallReadiness(moduleScores(seeded.attempts, ids), ids);
    const now = overallReadiness(moduleScores(after, ids), ids);
    expect(now).toBeGreaterThan(before);
    expect(moduleScores(after, ids)["2"]).toBe(83);
  });

  it("replaces existing progress instead of adding to it", () => {
    const twice = seedDemoProgress(seeded, course);
    expect(twice.attempts).toHaveLength(seeded.attempts.length);
  });
});
