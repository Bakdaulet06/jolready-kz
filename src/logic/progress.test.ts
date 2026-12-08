import { describe, expect, it } from "vitest";
import {
  currentStep, findStep, gradedUnits, lessonDone, lessonResult, lessonStepStates, moduleDone, moduleStates,
  moduleStepProgress, practicePath, stepLocked, stepPath, stepWeight, testResult, testUnlocked, type StepMap,
  lessonEntryStep, lessonState, moduleCurrentStep, neighbourSteps, stepPosition, nextOpenStep, retryIds, afterLesson,
} from "./progress.ts";
import type { Course, Lesson, Module, Step } from "../types.ts";

const l10n = (s: string) => ({ ru: s, kz: s });
const theory = (id: string): Step => ({ id, type: "theory", title: l10n(id), cards: [], keyPoints: [], rules: [] });
const tf = (id: string): Step => ({ id, type: "truefalse", statement: l10n(id), answer: true, explanation: l10n(""), rule: "" });
const scen = (id: string): Step => ({ id, type: "scenario", scenarioId: "s" });
const final = (id: string): Step => ({
  id,
  type: "finalRound",
  questions: [1, 2].map((n) => ({ id: `${id}.q${n}`, type: "truefalse", statement: l10n(""), answer: true, explanation: l10n(""), rule: "" })),
});
const lesson = (id: string, steps: Step[]): Lesson => ({ id, number: id, title: l10n(id), steps });
const mod = (id: string, lessons: Lesson[], test: Step[]): Module => ({ id, number: Number(id), title: l10n(id), lessons, test });

const L11 = lesson("1.1", [theory("1.1.1"), tf("1.1.2"), scen("1.1.3")]);
const L21 = lesson("2.1", [theory("2.1.1"), tf("2.1.2"), final("2.1.3")]);
const test1 = Array.from({ length: 10 }, (_, i) => tf(`1.test.${i + 1}`));
const course: Course = { modules: [mod("1", [L11], test1), mod("2", [L21], [])] };

const done = (...ids: string[]): StepMap => Object.fromEntries(ids.map((id) => [id, { done: true, correct: true, ts: 1 }]));
const answered = (map: Record<string, boolean | null>): StepMap =>
  Object.fromEntries(Object.entries(map).map(([id, correct]) => [id, { done: true, correct, ts: 1 }]));

describe("steps", () => {
  it("weighs scene steps 2", () => {
    expect(stepWeight(scen("x"))).toBe(2);
    expect(stepWeight(tf("x"))).toBe(1);
  });

  it("grades final-round questions one by one and theory not at all", () => {
    expect(gradedUnits(theory("x"))).toEqual([]);
    expect(gradedUnits(final("f"))).toEqual(["f.q1", "f.q2"]);
  });
});

describe("lessons", () => {
  it("locks tasks until the theory step is done", () => {
    expect(stepLocked(L11, "1.1.1", {})).toBe(false);
    expect(stepLocked(L11, "1.1.2", {})).toBe(true);
    expect(stepLocked(L11, "1.1.2", done("1.1.1"))).toBe(false);
  });

  it("gives checklist states", () => {
    expect(lessonStepStates(L11, {})).toEqual({ "1.1.1": "current", "1.1.2": "locked", "1.1.3": "locked" });
    expect(lessonStepStates(L11, done("1.1.1"))).toEqual({ "1.1.1": "done", "1.1.2": "current", "1.1.3": "open" });
  });

  it("is done when every step is done, right or wrong", () => {
    expect(lessonDone(L11, done("1.1.1", "1.1.2"))).toBe(false);
    expect(lessonDone(L11, answered({ "1.1.1": null, "1.1.2": false, "1.1.3": true }))).toBe(true);
  });

  it("counts results with final-round questions and lists wrong steps", () => {
    const steps = answered({ "2.1.1": null, "2.1.2": false, "2.1.3": true, "2.1.3.q1": true, "2.1.3.q2": false });
    expect(lessonResult(L21, steps)).toEqual({ correct: 1, total: 3, wrong: 2, wrongSteps: ["2.1.2", "2.1.3"] });
  });
});

describe("modules", () => {
  it("unlocks the test when all lessons are done", () => {
    expect(testUnlocked(course.modules[0], done("1.1.1", "1.1.2"))).toBe(false);
    expect(testUnlocked(course.modules[0], done("1.1.1", "1.1.2", "1.1.3"))).toBe(true);
  });

  it("passes the test at 7 of 10", () => {
    const m = course.modules[0];
    const seven = answered(Object.fromEntries(test1.map((s, i) => [s.id, i < 7])));
    const six = answered(Object.fromEntries(test1.map((s, i) => [s.id, i < 6])));
    expect(testResult(m, seven)).toEqual({ answered: 10, correct: 7, total: 10, needed: 7, passed: true });
    expect(testResult(m, six).passed).toBe(false);
    expect(testResult(m, done(...test1.slice(0, 7).map((s) => s.id))).passed).toBe(false);
  });

  it("shows lesson-step progress and module done", () => {
    expect(moduleStepProgress(course.modules[0], done("1.1.1"))).toEqual({ done: 1, total: 3, percent: 33 });
    expect(moduleDone(course.modules[1], done("2.1.1", "2.1.2", "2.1.3"))).toBe(true);
    expect(moduleDone(course.modules[0], done("1.1.1", "1.1.2", "1.1.3"))).toBe(false);
  });
});

describe("course", () => {
  it("continues at the first not-done step of the first not-finished lesson", () => {
    expect(currentStep(course, {})?.step.id).toBe("1.1.1");
    expect(currentStep(course, done("1.1.1", "1.1.2", "1.1.3", "2.1.1"))?.step.id).toBe("2.1.2");
  });

  it("falls back to an unpassed test, then to nothing", () => {
    const lessons = done("1.1.1", "1.1.2", "1.1.3", "2.1.1", "2.1.2", "2.1.3");
    expect(currentStep(course, lessons)).toMatchObject({ lesson: null, step: { id: "1.test.1" } });
    expect(currentStep(course, { ...lessons, ...done(...test1.map((s) => s.id)) })).toBeNull();
  });

  it("gives module states for the path", () => {
    expect(moduleStates(course, done("1.1.1"))).toEqual({ "1": "current", "2": "upcoming" });
  });

  it("finds steps, test steps and final-round questions and builds their routes", () => {
    expect(stepPath(findStep(course, "2.1.2")!)).toBe("/lessons/2/2.1/2.1.2");
    expect(findStep(course, "2.1.3.q2")?.step.id).toBe("2.1.3");
    expect(practicePath(course, "1.test.4")).toBe("/lessons/1/test");
    expect(practicePath(course, "9.9.9")).toBeNull();
  });
});

describe("screen helpers", () => {
  it("gives lesson states for the path", () => {
    const steps = done("1.1.1");
    const cur = currentStep(course, steps);
    expect(lessonState(L11, steps, cur)).toBe("current");
    expect(lessonState(L21, steps, cur)).toBe("open");
    expect(lessonState(L11, done("1.1.1", "1.1.2", "1.1.3"), null)).toBe("done");
  });

  it("opens a lesson at its first not-done step, or its first step when finished", () => {
    expect(lessonEntryStep(L11, done("1.1.1"))?.id).toBe("1.1.2");
    expect(lessonEntryStep(L11, done("1.1.1", "1.1.2", "1.1.3"))?.id).toBe("1.1.1");
  });

  it("continues a module inside that module, then its test", () => {
    expect(moduleCurrentStep(course.modules[1], {})?.step.id).toBe("2.1.1");
    expect(moduleCurrentStep(course.modules[0], done("1.1.1", "1.1.2", "1.1.3"))?.step.id).toBe("1.test.1");
    expect(moduleCurrentStep(course.modules[1], done("2.1.1", "2.1.2", "2.1.3"))).toBeNull();
  });

  it("gives the step position and neighbours", () => {
    expect(stepPosition(L11, "1.1.1")).toEqual({ index: 0, total: 3, percent: 33 });
    expect(stepPosition(L11, "1.1.3").percent).toBe(100);
    expect(neighbourSteps(L11, "1.1.2")).toEqual({ prev: L11.steps[0], next: L11.steps[2] });
    expect(neighbourSteps(L11, "1.1.3").next).toBeUndefined();
  });
});

describe("after a lesson", () => {
  it("goes to the next open step, wrapping to earlier reopened ones", () => {
    expect(nextOpenStep(L11, done("1.1.1"), "1.1.1")?.id).toBe("1.1.2");
    expect(nextOpenStep(L11, done("1.1.1", "1.1.3"), "1.1.3")?.id).toBe("1.1.2");
    expect(nextOpenStep(L11, done("1.1.1", "1.1.2"), "1.1.3")).toBeUndefined();
  });

  it("reopens wrong steps with their final-round questions", () => {
    expect(retryIds(L21, ["2.1.2", "2.1.3"])).toEqual(["2.1.2", "2.1.3", "2.1.3.q1", "2.1.3.q2"]);
  });

  it("continues to the next lesson, then the test, then the module page", () => {
    const m1 = course.modules[0];
    const all = done("1.1.1", "1.1.2", "1.1.3");
    expect(afterLesson(m1, L11, all)).toEqual({ kind: "test", path: "/lessons/1/test" });
    const two = { ...m1, lessons: [L11, L21] };
    expect(afterLesson(two, L11, all)).toEqual({ kind: "lesson", path: "/lessons/1/2.1/2.1.1" });
    expect(afterLesson(course.modules[1], L21, done("2.1.1", "2.1.2", "2.1.3"))).toEqual({ kind: "module", path: "/lessons/2" });
  });
});
