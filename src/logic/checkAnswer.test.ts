import { describe, expect, it } from "vitest";
import { checkFine, checkMcq, checkScenarioAnswer, checkSignMatch, checkTrueFalse, checkViolator } from "./checkAnswer.ts";
import type { FineStep, McqStep, ScenarioAnswer, SpotViolatorStep, TrueFalseStep } from "../types.ts";

describe("checkScenarioAnswer", () => {
  const order: ScenarioAnswer = { type: "order", order: ["B", "C", "A"] };

  it("accepts the exact order", () => {
    expect(checkScenarioAnswer(order, { type: "order", order: ["B", "C", "A"] })).toBe(true);
  });

  it("rejects a different order, a partial order and an extra car", () => {
    expect(checkScenarioAnswer(order, { type: "order", order: ["A", "B", "C"] })).toBe(false);
    expect(checkScenarioAnswer(order, { type: "order", order: ["B", "C"] })).toBe(false);
    expect(checkScenarioAnswer(order, { type: "order", order: ["B", "C", "A", "D"] })).toBe(false);
  });

  it("checks lane and stop/go answers", () => {
    expect(checkScenarioAnswer({ type: "lane", laneId: "l1" }, { type: "lane", laneId: "l1" })).toBe(true);
    expect(checkScenarioAnswer({ type: "lane", laneId: "l1" }, { type: "lane", laneId: "l2" })).toBe(false);
    expect(checkScenarioAnswer({ type: "stopgo", action: "stop" }, { type: "stopgo", action: "stop" })).toBe(true);
    expect(checkScenarioAnswer({ type: "stopgo", action: "stop" }, { type: "stopgo", action: "go" })).toBe(false);
  });

  it("never matches answers of a different type", () => {
    expect(checkScenarioAnswer({ type: "lane", laneId: "l1" }, { type: "stopgo", action: "stop" })).toBe(false);
  });
});

describe("step checks", () => {
  it("mcq compares the chosen index", () => {
    const q = { correct: 2 } as McqStep;
    expect(checkMcq(q, 2)).toBe(true);
    expect(checkMcq(q, 0)).toBe(false);
  });

  it("true/false, fine and violator compare the answer", () => {
    expect(checkTrueFalse({ answer: false } as TrueFalseStep, false)).toBe(true);
    expect(checkTrueFalse({ answer: false } as TrueFalseStep, true)).toBe(false);
    expect(checkFine({ correctMrp: 10 } as FineStep, 10)).toBe(true);
    expect(checkFine({ correctMrp: 10 } as FineStep, 5)).toBe(false);
    expect(checkViolator({ violator: "B" } as SpotViolatorStep, "B")).toBe(true);
    expect(checkViolator({ violator: "B" } as SpotViolatorStep, "A")).toBe(false);
  });

  it("sign matching is right only with no wrong taps", () => {
    expect(checkSignMatch(0)).toBe(true);
    expect(checkSignMatch(1)).toBe(false);
  });
});
