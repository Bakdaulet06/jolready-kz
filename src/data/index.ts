// Typed access to the content files. Replace the JSON files with real content — no code changes needed.
import type { Lesson, QuizQuestion, Scenario, Topic } from "../types.ts";
import topicsRaw from "./topics.json";
import lessonsRaw from "./lessons.json";
import quizzesRaw from "./quizzes.json";
import scenariosRaw from "./scenarios.json";

export const topics = topicsRaw as Topic[];
export const lessons = lessonsRaw as Lesson[];
export const quizzes = quizzesRaw as QuizQuestion[];
export const scenarios = scenariosRaw as Scenario[];
