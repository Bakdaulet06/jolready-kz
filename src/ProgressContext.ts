import { createContext, useContext } from "react";
import type { Attempt, Lang } from "./types.ts";

export type ProgressValue = {
  attempts: Attempt[];
  lang: Lang;
  setLang: (lang: Lang) => void;
  recordAttempt: (attempt: Attempt) => void;
  reset: () => void;
};

export const ProgressContext = createContext<ProgressValue | null>(null);

export function useProgress(): ProgressValue {
  const value = useContext(ProgressContext);
  if (!value) throw new Error("useProgress must be used inside <ProgressProvider>");
  return value;
}
