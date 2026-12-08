// Course progress (see CLAUDE.md "Progress logic"). Pure functions over the course data and the saved
// step map; they work for any number of modules, lessons and steps.
import type { Course, Lesson, Module, Step, StepProgress } from "../types.ts";

export type StepMap = Record<string, StepProgress>;

/** Share of module-test steps that must be right: 7 of 10. */
export const TEST_PASS_SHARE = 0.7;

/** scenario / spotViolator weigh 2 in readiness, everything else 1. */
export function stepWeight(step: Step): 1 | 2 {
  return step.type === "scenario" || step.type === "spotViolator" ? 2 : 1;
}

export const isDone = (steps: StepMap, stepId: string) => !!steps[stepId]?.done;

/** All steps that hold a right/wrong answer: final-round questions count one by one. */
export function gradedUnits(step: Step): string[] {
  if (step.type === "theory") return [];
  if (step.type === "finalRound") return step.questions.map((q) => q.id);
  return [step.id];
}

// ---------- Lessons ----------

export const lessonDone = (lesson: Lesson, steps: StepMap) => lesson.steps.every((s) => isDone(steps, s.id));

export function lessonProgress(lesson: Lesson, steps: StepMap): { done: number; total: number } {
  return { done: lesson.steps.filter((s) => isDone(steps, s.id)).length, total: lesson.steps.length };
}

/** Task steps stay locked until the lesson's theory step is done. */
export function stepLocked(lesson: Lesson, stepId: string, steps: StepMap): boolean {
  const theory = lesson.steps.find((s) => s.type === "theory");
  if (!theory || theory.id === stepId) return false;
  return !isDone(steps, theory.id);
}

export type StepState = "done" | "current" | "open" | "locked";

/** Checklist state of every step of a lesson: done ✓, current (first not done), open, or locked. */
export function lessonStepStates(lesson: Lesson, steps: StepMap): Record<string, StepState> {
  const firstOpen = lesson.steps.find((s) => !isDone(steps, s.id))?.id;
  return Object.fromEntries(
    lesson.steps.map((s) => [
      s.id,
      isDone(steps, s.id) ? "done" : s.id === firstOpen ? "current" : stepLocked(lesson, s.id, steps) ? "locked" : "open",
    ]),
  );
}

/**
 * Result for the lesson-complete screen: right answers out of all graded answers
 * (final-round questions one by one), and the steps holding a wrong answer ("Повторить ошибки").
 */
export function lessonResult(lesson: Lesson, steps: StepMap): { correct: number; total: number; wrong: number; wrongSteps: string[] } {
  let correct = 0;
  let total = 0;
  const wrongSteps: string[] = [];
  for (const step of lesson.steps) {
    const units = gradedUnits(step);
    total += units.length;
    const right = units.filter((id) => steps[id]?.correct === true).length;
    correct += right;
    if (units.some((id) => steps[id]?.correct === false)) wrongSteps.push(step.id);
  }
  const wrong = lesson.steps.flatMap(gradedUnits).filter((id) => steps[id]?.correct === false).length;
  return { correct, total, wrong, wrongSteps };
}

// ---------- Modules ----------

export const moduleLessonsDone = (module: Module, steps: StepMap) => module.lessons.filter((l) => lessonDone(l, steps)).length;

/** Done lesson steps out of all lesson steps, with a rounded percent. */
export function moduleStepProgress(module: Module, steps: StepMap): { done: number; total: number; percent: number } {
  const all = module.lessons.flatMap((l) => l.steps);
  const done = all.filter((s) => isDone(steps, s.id)).length;
  return { done, total: all.length, percent: all.length ? Math.round((done / all.length) * 100) : 0 };
}

/** The module test opens when every lesson of the module is done. */
export const testUnlocked = (module: Module, steps: StepMap) => module.lessons.every((l) => lessonDone(l, steps));

export function testResult(module: Module, steps: StepMap): { answered: number; correct: number; total: number; needed: number; passed: boolean } {
  const total = module.test.length;
  const answered = module.test.filter((s) => isDone(steps, s.id)).length;
  const correct = module.test.filter((s) => steps[s.id]?.correct === true).length;
  const needed = Math.ceil(total * TEST_PASS_SHARE);
  return { answered, correct, total, needed, passed: total > 0 && answered === total && correct >= needed };
}

/** A module is finished when all its lessons are done and its test is passed (or it has no test). */
export function moduleDone(module: Module, steps: StepMap): boolean {
  return testUnlocked(module, steps) && (module.test.length === 0 || testResult(module, steps).passed);
}

// ---------- Course ----------

export type StepRef = { module: Module; lesson: Lesson | null; step: Step };

/**
 * "Продолжить": the first not-done step of the first not-finished lesson.
 * When every lesson is done, the first module whose test isn't passed. null = everything finished.
 */
export function currentStep(course: Course, steps: StepMap): StepRef | null {
  for (const module of course.modules) {
    for (const lesson of module.lessons) {
      const step = lesson.steps.find((s) => !isDone(steps, s.id));
      if (step) return { module, lesson, step };
    }
  }
  for (const module of course.modules) {
    if (module.test.length && !testResult(module, steps).passed) return { module, lesson: null, step: module.test[0] };
  }
  return null;
}

export type ModuleState = "done" | "current" | "upcoming";

/** Path view: done modules, the one holding the current step, and the rest. */
export function moduleStates(course: Course, steps: StepMap): Record<string, ModuleState> {
  const current = currentStep(course, steps)?.module.id;
  return Object.fromEntries(
    course.modules.map((m) => [m.id, moduleDone(m, steps) ? "done" : m.id === current ? "current" : "upcoming"]),
  );
}

/** Finds a step anywhere: lesson steps, test steps or final-round questions (returned as their round). */
export function findStep(course: Course, stepId: string): StepRef | null {
  for (const module of course.modules) {
    for (const lesson of module.lessons) {
      const step = lesson.steps.find((s) => s.id === stepId || (s.type === "finalRound" && s.questions.some((q) => q.id === stepId)));
      if (step) return { module, lesson, step };
    }
    const step = module.test.find((s) => s.id === stepId);
    if (step) return { module, lesson: null, step };
  }
  return null;
}

/** Route of a lesson step. */
export const stepPath = (ref: { module: Module; lesson: Lesson | null; step: Step }) =>
  ref.lesson ? `/lessons/${ref.module.id}/${ref.lesson.id}/${ref.step.id}` : `/lessons/${ref.module.id}/test`;

/** Route of a step by id ("2.2.3"), for "Потренироваться" links. */
export function practicePath(course: Course, stepId: string): string | null {
  const ref = findStep(course, stepId);
  return ref ? stepPath(ref) : null;
}

// ---------- Screens: path, module page, step outline ----------

export type LessonState = "done" | "current" | "open";

/** Path / module page: a lesson is done, holds the course's current step, or is open. */
export function lessonState(lesson: Lesson, steps: StepMap, current: StepRef | null): LessonState {
  if (lessonDone(lesson, steps)) return "done";
  return current?.lesson?.id === lesson.id ? "current" : "open";
}

/** Where a lesson opens: its first not-done step, or its first step when it is finished. */
export function lessonEntryStep(lesson: Lesson, steps: StepMap): Step | undefined {
  return lesson.steps.find((s) => !isDone(steps, s.id)) ?? lesson.steps[0];
}

/** "Продолжить" on a module page: the module's own next step, then its test; null = module finished. */
export function moduleCurrentStep(module: Module, steps: StepMap): StepRef | null {
  for (const lesson of module.lessons) {
    const step = lesson.steps.find((s) => !isDone(steps, s.id));
    if (step) return { module, lesson, step };
  }
  if (module.test.length && !testResult(module, steps).passed) return { module, lesson: null, step: module.test[0] };
  return null;
}

/** Step header "Прогресс": how far into the lesson this step is (step 1 of 8 → 13 %). */
export function stepPosition(lesson: Lesson, stepId: string): { index: number; total: number; percent: number } {
  const index = lesson.steps.findIndex((s) => s.id === stepId);
  const total = lesson.steps.length;
  return { index, total, percent: total && index >= 0 ? Math.round(((index + 1) / total) * 100) : 0 };
}

/** The steps before and after this one in the lesson (for "Далее"). */
export function neighbourSteps(lesson: Lesson, stepId: string): { prev?: Step; next?: Step } {
  const i = lesson.steps.findIndex((s) => s.id === stepId);
  return { prev: i > 0 ? lesson.steps[i - 1] : undefined, next: i >= 0 ? lesson.steps[i + 1] : undefined };
}

/**
 * "Далее": the next not-done step after this one, else the first not-done step before it
 * (after "Повторить ошибки" only the reopened steps are left). undefined = nothing left → lesson complete.
 */
export function nextOpenStep(lesson: Lesson, steps: StepMap, currentId: string): Step | undefined {
  const i = lesson.steps.findIndex((s) => s.id === currentId);
  const open = (s: Step) => s.id !== currentId && !isDone(steps, s.id);
  return lesson.steps.slice(i + 1).find(open) ?? lesson.steps.slice(0, Math.max(i, 0)).find(open);
}

/** Ids to forget for "Повторить ошибки": the wrong steps and, for a final round, its questions. */
export function retryIds(lesson: Lesson, wrongSteps: string[]): string[] {
  return lesson.steps.filter((s) => wrongSteps.includes(s.id)).flatMap((s) => [s.id, ...gradedUnits(s).filter((id) => id !== s.id)]);
}

/** Where to go after a finished lesson: the next lesson, else the module test, else the module page. */
export function afterLesson(module: Module, lesson: Lesson, steps: StepMap): { kind: "lesson" | "test" | "module"; path: string } {
  const i = module.lessons.findIndex((l) => l.id === lesson.id);
  const next = module.lessons[i + 1];
  const entry = next && lessonEntryStep(next, steps);
  if (next && entry) return { kind: "lesson", path: stepPath({ module, lesson: next, step: entry }) };
  if (module.test.length && testUnlocked(module, steps)) return { kind: "test", path: `/lessons/${module.id}/test` };
  return { kind: "module", path: `/lessons/${module.id}` };
}
