import type { QuizQuestion, ScenarioAnswer } from "../types.ts";

/** True when the user's answer matches the expected one. Different answer types never match. */
export function checkScenarioAnswer(expected: ScenarioAnswer, given: ScenarioAnswer): boolean {
  switch (expected.type) {
    case "order":
      return (
        given.type === "order" &&
        given.order.length === expected.order.length &&
        given.order.every((id, i) => id === expected.order[i])
      );
    case "lane":
      return given.type === "lane" && given.laneId === expected.laneId;
    case "stopgo":
      return given.type === "stopgo" && given.action === expected.action;
  }
}

export function checkQuizAnswer(question: QuizQuestion, chosenIndex: number): boolean {
  return chosenIndex === question.correctIndex;
}
