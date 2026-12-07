import { describe, expect, it } from "vitest";
import { checkQuizAnswer, checkScenarioAnswer } from "./checkAnswer.ts";
import type { QuizQuestion, ScenarioAnswer } from "../types.ts";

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

describe("checkQuizAnswer", () => {
  const q = { correctIndex: 2 } as QuizQuestion;
  it("compares the chosen index with the correct one", () => {
    expect(checkQuizAnswer(q, 2)).toBe(true);
    expect(checkQuizAnswer(q, 0)).toBe(false);
  });
});
