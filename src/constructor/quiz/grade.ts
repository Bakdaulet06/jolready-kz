// «Проверь себя» grading (pure). The user taps participants one by one; the solver's steps say who goes when.
// Position k of the answer belongs to a step (steps flattened in order), and the pick there is right when it
// belongs to that same step — so participants of one step may be tapped in any order among themselves.
// Participants on red belong to no step: tapping one is always wrong.

export type GradedPick = {
  id: string;
  /** 1-based step this position of the answer stands for. */
  expectedStep: number;
  /** 1-based step of the picked participant; null if it doesn't move (red light). */
  actualStep: number | null;
  correct: boolean;
};

export type Grade = { picks: GradedPick[]; correct: number; total: number; allCorrect: boolean };

/** How many taps an answer takes: everyone who moves. */
export const answerLength = (steps: string[][]): number => steps.reduce((n, s) => n + s.length, 0);

export function stepOf(steps: string[][], id: string): number | null {
  const i = steps.findIndex((s) => s.includes(id));
  return i === -1 ? null : i + 1;
}

/** May `id` be tapped next? Not twice, and not past the answer's length. */
export function canPick(steps: string[][], picks: string[], id: string): boolean {
  return !picks.includes(id) && picks.length < answerLength(steps);
}

export function grade(steps: string[][], picks: string[]): Grade {
  const expected = steps.flatMap((s, i) => s.map(() => i + 1));
  const graded = picks.slice(0, expected.length).map((id, k) => {
    const actualStep = stepOf(steps, id);
    return { id, expectedStep: expected[k], actualStep, correct: actualStep === expected[k] };
  });
  const correct = graded.filter((p) => p.correct).length;
  return { picks: graded, correct, total: expected.length, allCorrect: correct === expected.length && graded.length === expected.length };
}
