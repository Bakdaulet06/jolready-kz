// The Home roadmap ("Путь"): one stage per topic, steps Lesson → Quiz → Scenarios.
// Pure: statuses are computed from saved progress. Nothing is locked; statuses only guide.
import type { Attempt, Lesson, QuizQuestion, Scenario, Topic, TopicId } from "../types.ts";
import { topicScore } from "./readiness.ts";

export type StepStatus = "done" | "current" | "upcoming";
export type StageStatus = "done" | "current" | "later";

export type RoadmapStep =
  | { kind: "lesson"; to: string; status: StepStatus; minutes: number }
  | { kind: "quiz"; to: string; status: StepStatus; correct: number; answered: number; total: number }
  | { kind: "scenario"; to: string; status: StepStatus; scenario: Scenario };

export type RoadmapStage = {
  topic: Topic;
  lesson?: Lesson;
  status: StageStatus;
  score: number;
  steps: RoadmapStep[];
};

export type RoadmapInput = {
  topics: Topic[];
  lessons: Lesson[];
  quizzes: QuizQuestion[];
  scenarios: Scenario[];
  attempts: Attempt[];
  lessonsRead: TopicId[];
};

const WORDS_PER_MINUTE = 180;

/** Reading time of a lesson in whole minutes (at least 1), from the Russian text. */
export function readingMinutes(lesson?: Lesson): number {
  if (!lesson) return 1;
  const text = [...lesson.body, ...lesson.keyRules].map((p) => p.ru).join(" ");
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}

/** Latest attempt for each question of the topic's quiz. */
function quizProgress(questions: QuizQuestion[], attempts: Attempt[]) {
  let correct = 0;
  let answered = 0;
  for (const q of questions) {
    const latest = attempts.filter((a) => a.kind === "quiz" && a.itemId === q.id).sort((a, b) => b.ts - a.ts)[0];
    if (latest) {
      answered++;
      if (latest.correct) correct++;
    }
  }
  return { correct, answered, total: questions.length };
}

export function buildRoadmap(input: RoadmapInput): RoadmapStage[] {
  const { topics, lessons, quizzes, scenarios, attempts, lessonsRead } = input;

  // 1. Which steps are done, per topic.
  const stages: RoadmapStage[] = topics.map((topic) => {
    const lesson = lessons.find((l) => l.topicId === topic.id);
    const quiz = quizProgress(
      quizzes.filter((q) => q.topicId === topic.id),
      attempts,
    );
    const steps: RoadmapStep[] = [
      {
        kind: "lesson",
        to: `/lesson/${topic.id}`,
        status: lessonsRead.includes(topic.id) ? "done" : "upcoming",
        minutes: readingMinutes(lesson),
      },
      {
        kind: "quiz",
        to: `/quiz/${topic.id}`,
        status: quiz.total > 0 && quiz.answered === quiz.total ? "done" : "upcoming",
        ...quiz,
      },
      ...scenarios
        .filter((s) => s.topicId === topic.id)
        .map(
          (s): RoadmapStep => ({
            kind: "scenario",
            to: `/scenario/${s.id}`,
            status: attempts.some((a) => a.itemId === s.id && a.correct) ? "done" : "upcoming",
            scenario: s,
          }),
        ),
    ];
    const allDone = steps.every((st) => st.status === "done");
    return { topic, lesson, status: allDone ? "done" : "later", score: topicScore(attempts, topic.id), steps };
  });

  // 2. The first unfinished stage is current; its first unfinished step is the current step.
  const current = stages.find((s) => s.status !== "done");
  if (current) {
    current.status = "current";
    const step = current.steps.find((st) => st.status !== "done");
    if (step) step.status = "current";
  }
  return stages;
}

/** The step the "Продолжить" button should open, if any. */
export function currentStep(stages: RoadmapStage[]): RoadmapStep | undefined {
  return stages.find((s) => s.status === "current")?.steps.find((st) => st.status === "current");
}
