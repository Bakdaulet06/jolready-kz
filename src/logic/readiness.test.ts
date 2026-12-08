import { describe, expect, it } from "vitest";
import { runStart, moduleScore, moduleScoreBefore, moduleScores, overallReadiness, readinessTone, recentMistakes, reviewNext, startedModules } from "./readiness.ts";
import type { Attempt } from "../types.ts";

const MODULES = ["1", "2", "3", "4"];
let clock = 0;
const at = (moduleId: string, weight: 1 | 2, correct: boolean, extra: Partial<Attempt> = {}): Attempt => ({
  stepId: `${moduleId}.x.${clock}`,
  moduleId,
  weight,
  correct,
  ts: ++clock,
  ...extra,
});

describe("readiness", () => {
  it("is 0 everywhere with no attempts", () => {
    const scores = moduleScores([], MODULES);
    expect(Object.values(scores)).toEqual([0, 0, 0, 0]);
    expect(overallReadiness(scores, MODULES)).toBe(0);
    expect(overallReadiness({}, [])).toBe(0);
  });

  it("is 100 for a module with only correct answers", () => {
    expect(moduleScore([at("1", 1, true), at("1", 2, true)], "1")).toBe(100);
  });

  it("weighs scene steps 2 and the rest 1", () => {
    expect(moduleScore([at("1", 2, true), at("1", 1, false)], "1")).toBe(67);
    expect(moduleScore([at("1", 2, false), at("1", 1, true)], "1")).toBe(33);
  });

  it("counts only the last 10 attempts of a module", () => {
    const old = [at("1", 1, false), at("1", 1, false)];
    const recent = Array.from({ length: 10 }, () => at("1", 1, true));
    expect(moduleScore([...old, ...recent], "1")).toBe(100);
  });

  it("ignores retries", () => {
    const attempts = [at("1", 2, false), at("1", 2, true, { retry: true })];
    expect(moduleScore(attempts, "1")).toBe(0);
    expect(recentMistakes(attempts, "1")).toBe(1);
  });

  it("gives the score before a moment in time", () => {
    const a = at("2", 1, true);
    const b = at("2", 1, false);
    expect(moduleScoreBefore([a, b], "2", b.ts)).toBe(100);
    expect(moduleScore([a, b], "2")).toBe(50);
  });

  it("averages the modules for the overall score", () => {
    expect(overallReadiness({ "1": 100, "2": 50, "3": 0, "4": 25 }, MODULES)).toBe(44);
  });

  it("lists the weakest started modules first, ties in course order", () => {
    expect(reviewNext({ "1": 80, "2": 20, "3": 40, "4": 10 }, MODULES, MODULES)).toEqual(["4", "2"]);
    expect(reviewNext({ "1": 50, "2": 20, "3": 50, "4": 20 }, MODULES, MODULES)).toEqual(["2", "4"]);
    expect(reviewNext({}, MODULES, [])).toEqual(["1", "2"]);
  });

  it("puts modules not started yet after started ones", () => {
    expect(reviewNext({ "1": 80, "2": 20, "3": 40, "4": 0 }, MODULES, ["1", "2", "3"])).toEqual(["2", "3"]);
  });

  it("knows which modules are started", () => {
    expect(startedModules([at("3", 1, true)], MODULES)).toEqual(["3"]);
  });

  it("colours scores: ≥ 75 success, 50–74 warning, < 50 error, nothing yet neutral", () => {
    expect(readinessTone(75)).toBe("success");
    expect(readinessTone(74)).toBe("warning");
    expect(readinessTone(50)).toBe("warning");
    expect(readinessTone(49)).toBe("error");
    expect(readinessTone(0, false)).toBe("neutral");
  });
});

describe("runStart", () => {
  it("is the earliest of the latest attempts per unit", () => {
    const a1 = { stepId: "x", moduleId: "1", weight: 1 as const, correct: false, ts: 1 };
    const a2 = { stepId: "x", moduleId: "1", weight: 1 as const, correct: true, ts: 10 };
    const b = { stepId: "y", moduleId: "1", weight: 1 as const, correct: true, ts: 12 };
    expect(runStart([a1, a2, b], ["x", "y"])).toBe(10);
    expect(runStart([a1], ["z"])).toBeUndefined();
  });
});
