// Answer checks for every step type. Pure functions.
import type { FineStep, McqStep, ScenarioAnswer, SpotViolatorStep, TrueFalseStep } from "../types.ts";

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

export const checkMcq = (step: McqStep, chosenIndex: number) => chosenIndex === step.correct;

export const checkTrueFalse = (step: TrueFalseStep, said: boolean) => said === step.answer;

export const checkFine = (step: FineStep, mrp: number) => mrp === step.correctMrp;

export const checkViolator = (step: SpotViolatorStep, carId: string) => carId === step.violator;

/** Sign matching counts as correct only when every pair was found without a wrong tap. */
export const checkSignMatch = (wrongTaps: number) => wrongTaps === 0;
