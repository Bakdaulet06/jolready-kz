import { createContext, useContext } from "react";
import type { Attempt, Lang, StepProgress } from "./types.ts";

export type AnswerInput = {
  stepId: string;
  moduleId: string;
  weight: 1 | 2;
  correct: boolean;
  /** Not the first try in this session: marks the step done, doesn't count toward readiness. */
  retry?: boolean;
};

export type ProgressValue = {
  lang: Lang;
  steps: Record<string, StepProgress>;
  attempts: Attempt[];
  setLang: (lang: Lang) => void;
  /** Theory finished (no right/wrong). */
  completeStep: (stepId: string) => void;
  /** An answer: marks the step done with its result and records the attempt (the provider stamps the time). */
  answerStep: (answer: AnswerInput) => void;
  /** Forgets these steps (retry a module test, "Повторить ошибки"); attempts stay for readiness. */
  clearSteps: (stepIds: string[]) => void;
  reset: () => void;
  /** Replaces progress with the demo-script starting point (see seedDemoProgress). */
  seedDemo: () => void;
};

export const ProgressContext = createContext<ProgressValue | null>(null);

export function useProgress(): ProgressValue {
  const value = useContext(ProgressContext);
  if (!value) throw new Error("useProgress must be used inside <ProgressProvider>");
  return value;
}
