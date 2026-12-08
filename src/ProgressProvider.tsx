import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ProgressContext, type ProgressValue } from "./ProgressContext.ts";
import { loadState, resetProgress, saveState, seedDemoProgress } from "./logic/storage.ts";
import { course } from "./data/index.ts";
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
      reset: () => setState(resetProgress),
      seedDemo: () => setState((s) => seedDemoProgress(s, course)),
    }),
    [state],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}
