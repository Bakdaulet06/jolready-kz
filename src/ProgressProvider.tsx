import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ProgressContext, type ProgressValue } from "./ProgressContext.ts";
import { loadState, resetProgress, saveState, seedDemoProgress } from "./logic/storage.ts";
import { answerAttempt, newSessionId, withAnswer, withFinished, withSessionStarted } from "./logic/trainer.ts";
import { withAssessmentAnswer, withAssessmentStarted, withSus } from "./logic/evaluation.ts";
import { almaty as almatyContent, course } from "./data/index.ts";
import type { StoredState } from "./types.ts";

/** `?demo=1` in the address loads the demo-script starting point (CLAUDE.md "seedDemoProgress"). */
function initialState(): StoredState {
  const state = loadState();
  const demo = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("demo") === "1";
  return demo ? seedDemoProgress(state, course) : state;
}

export default function ProgressProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initialState);

  useEffect(() => saveState(state), [state]);

  useEffect(() => {
    document.documentElement.lang = state.lang === "kz" ? "kk" : "ru";
  }, [state.lang]);

  const value = useMemo<ProgressValue>(
    () => ({
      lang: state.lang,
      steps: state.steps,
      attempts: state.attempts,
      setLang: (lang) => setState((s) => ({ ...s, lang })),
      completeStep: (stepId) =>
        setState((s) => ({ ...s, steps: { ...s.steps, [stepId]: { done: true, correct: null, ts: Date.now() } } })),
      answerStep: ({ stepId, moduleId, weight, correct, retry }) => {
        const ts = Date.now();
        setState((s) => ({
          ...s,
          steps: { ...s.steps, [stepId]: { done: true, correct, ts } },
          attempts: [...s.attempts, { stepId, moduleId, weight, correct, ts, ...(retry ? { retry: true } : {}) }],
        }));
      },
      clearSteps: (stepIds) =>
        setState((s) => ({ ...s, steps: Object.fromEntries(Object.entries(s.steps).filter(([id]) => !stepIds.includes(id))) })),
      almaty: state.almaty,
      startSession: (session) => setState((s) => ({ ...s, almaty: withSessionStarted(s.almaty, session, Date.now()) })),
      answerSession: (answer) =>
        setState((s) => {
          const almaty = withAnswer(s.almaty, answer);
          if (almaty === s.almaty) return s;
          return { ...s, almaty, attempts: [...s.attempts, answerAttempt(answer)] };
        }),
      finishSession: (id) => setState((s) => ({ ...s, almaty: withFinished(s.almaty, Date.now(), id) })),
      startAssessment: (phase, profile) => {
        const newId = newSessionId();
        const now = Date.now();
        setState((s) => ({ ...s, almaty: withAssessmentStarted(s.almaty, { phase, scenarios: almatyContent.scenarios, profile, newId, now }) }));
      },
      answerAssessment: (phase, answer) =>
        setState((s) => {
          const almaty = withAssessmentAnswer(s.almaty, phase, answer);
          if (almaty === s.almaty) return s;
          return { ...s, almaty, attempts: [...s.attempts, answerAttempt(answer)] };
        }),
      saveSus: (answers, comment) => setState((s) => ({ ...s, almaty: withSus(s.almaty, answers, comment, Date.now()) })),
      reset: () => setState(resetProgress),
      seedDemo: () => setState((s) => seedDemoProgress(s, course)),
    }),
    [state],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}
