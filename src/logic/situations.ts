// The Situations list: every road-scene step of the lessons, plus scenarios no lesson uses yet ("скоро").
import type { Course, Lesson, Module, Scenario, ScenarioStep, SpotViolatorStep } from "../types.ts";

export type SituationItem = {
  module: Module;
  lesson: Lesson;
  step: ScenarioStep | SpotViolatorStep;
  scenario?: Scenario;
  /** 1-based step number in the lesson. */
  position: number;
  /** The lesson's last step ("финал урока"). */
  final: boolean;
};

export function situationList(course: Course, scenarios: Scenario[]): { items: SituationItem[]; upcoming: Scenario[] } {
  const items: SituationItem[] = [];
  for (const module of course.modules) {
    for (const lesson of module.lessons) {
      lesson.steps.forEach((step, i) => {
        if (step.type !== "scenario" && step.type !== "spotViolator") return;
        const scenario = step.type === "scenario" ? scenarios.find((s) => s.id === step.scenarioId) : undefined;
        items.push({ module, lesson, step, scenario, position: i + 1, final: i === lesson.steps.length - 1 });
      });
    }
  }
  const used = new Set(items.map((x) => x.scenario?.id).filter(Boolean));
  return { items, upcoming: scenarios.filter((s) => !used.has(s.id)) };
}
