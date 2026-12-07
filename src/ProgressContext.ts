import { createContext, useContext } from "react";
import type { Attempt, Lang, TopicId } from "./types.ts";

export type ProgressValue = {
  attempts: Attempt[];
  lessonsRead: TopicId[];
  lang: Lang;
  setLang: (lang: Lang) => void;
  /** Saves an attempt; the provider stamps the time. */
  recordAttempt: (attempt: Omit<Attempt, "ts">) => void;
  markLessonRead: (topicId: TopicId) => void;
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
