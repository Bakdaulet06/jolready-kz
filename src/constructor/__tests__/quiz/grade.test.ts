import { describe, expect, test } from "vitest";
import { answerLength, canPick, grade, stepOf } from "../../quiz/grade.ts";

// The design's example: B and C together, then A.
const steps = [["B", "C"], ["A"]];

describe("grade", () => {
  test("the right order is right", () => {
    expect(grade(steps, ["B", "C", "A"])).toMatchObject({ correct: 3, total: 3, allCorrect: true });
  });

  test("participants of one step may be tapped in any order", () => {
    expect(grade(steps, ["C", "B", "A"]).allCorrect).toBe(true);
  });

  test("the design's wrong answer B, A, C: only B is in its place", () => {
    const g = grade(steps, ["B", "A", "C"]);
    expect(g.picks.map((p) => p.correct)).toEqual([true, false, false]);
    expect(g.picks.map((p) => [p.expectedStep, p.actualStep])).toEqual([
      [1, 1],
      [1, 2],
      [2, 1],
    ]);
    expect(g).toMatchObject({ correct: 1, total: 3, allCorrect: false });
  });

  test("an incomplete answer is never all correct", () => {
    expect(grade(steps, ["B", "C"])).toMatchObject({ correct: 2, allCorrect: false });
    expect(grade(steps, [])).toMatchObject({ correct: 0, total: 3, allCorrect: false });
  });

  test("a participant on red (in no step) is always wrong", () => {
    const g = grade([["A"], ["B"]], ["R", "A"]);
    expect(g.picks[0]).toMatchObject({ id: "R", actualStep: null, correct: false });
    expect(g.picks[1].correct).toBe(false); // A is in step 1, the 2nd position is step 2
  });

  test("extra picks beyond the answer are ignored", () => {
    expect(grade([["A"]], ["A", "B"]).picks).toHaveLength(1);
  });
});

describe("helpers", () => {
  test("answerLength, stepOf", () => {
    expect(answerLength(steps)).toBe(3);
    expect(stepOf(steps, "C")).toBe(1);
    expect(stepOf(steps, "A")).toBe(2);
    expect(stepOf(steps, "Z")).toBeNull();
  });

  test("canPick: no repeats, no more than the answer's length", () => {
    expect(canPick(steps, [], "A")).toBe(true);
    expect(canPick(steps, ["A"], "A")).toBe(false);
    expect(canPick(steps, ["A", "B", "C"], "D")).toBe(false);
  });
});
