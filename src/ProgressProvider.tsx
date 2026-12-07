import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ProgressContext, type ProgressValue } from "./ProgressContext.ts";
import { loadState, resetProgress, saveState } from "./logic/storage.ts";

export default function ProgressProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(loadState);

  useEffect(() => saveState(state), [state]);

  useEffect(() => {
    document.documentElement.lang = state.lang === "kz" ? "kk" : "ru";
  }, [state.lang]);

  const value = useMemo<ProgressValue>(
    () => ({
      attempts: state.attempts,
      lessonsRead: state.lessonsRead,
      lang: state.lang,
      setLang: (lang) => setState((s) => ({ ...s, lang })),
      recordAttempt: (attempt) => setState((s) => ({ ...s, attempts: [...s.attempts, attempt] })),
      markLessonRead: (topicId) =>
        setState((s) => (s.lessonsRead.includes(topicId) ? s : { ...s, lessonsRead: [...s.lessonsRead, topicId] })),
      reset: () => setState(resetProgress),
    }),
    [state],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}
