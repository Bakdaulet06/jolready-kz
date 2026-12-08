import { Link, Navigate, useParams } from "react-router-dom";
import { useProgress } from "../ProgressContext.ts";
import { useT } from "../i18n/useT.ts";
import { course } from "../data/index.ts";
import {
  currentStep, isDone, lessonProgress, lessonState, lessonStepStates, moduleCurrentStep, moduleStepProgress, stepPath,
  testResult, testUnlocked,
} from "../logic/progress.ts";
import Button from "../components/ui/Button.tsx";
import Icon from "../components/ui/Icon.tsx";
import StepStatusDot from "../components/ui/StepStatusDot.tsx";
import { stepLabel } from "../components/lesson/stepLabel.ts";
import type { Lesson, Module } from "../types.ts";

/** Module page: lessons with their step checklist, then the module test (design tpl-lessons, view "module"). */
export default function ModulePage() {
  const { moduleId } = useParams();
  const { t, pick } = useT();
  const { steps } = useProgress();
  const module = course.modules.find((m) => m.id === moduleId);
  if (!module) return <Navigate to="/lessons" replace />;

  const next = moduleCurrentStep(module, steps);
  const current = currentStep(course, steps);

  return (
    <div className="max-w-3xl w-full mx-auto px-4 md:px-8 py-8 flex flex-col gap-6">
      <div className="flex flex-col gap-4 pb-5 border-b border-light-outline-variant">
        <Link to="/lessons" className="self-start font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface flex items-center gap-1.5">
          <Icon name="arrow_back" size={18} />
          <span>{t("pages.lessons")}</span>
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="font-mono text-label-sm text-light-on-surface-variant">{t("lessons.module", { n: module.number })}</span>
            <h1 className="font-headline text-headline-lg text-light-on-surface">{pick(module.title)}</h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="font-mono text-headline-md text-light-on-surface tabular-nums">{moduleStepProgress(module, steps).percent}%</span>
            {next && <Button to={stepPath(next)}>{t("lessons.continue")}</Button>}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {module.lessons.map((lesson) => (
          <LessonCard key={lesson.id} module={module} lesson={lesson} isCurrent={lessonState(lesson, steps, current) === "current"} />
        ))}
        <TestCard module={module} />
      </div>
    </div>
  );
}

function LessonCard({ module, lesson, isCurrent }: { module: Module; lesson: Lesson; isCurrent: boolean }) {
  const { t, pick } = useT();
  const { steps } = useProgress();
  const p = lessonProgress(lesson, steps);
  const states = lessonStepStates(lesson, steps);
  const title = t("lessons.lessonTitle", { n: lesson.number, title: pick(lesson.title) });
  const theory = lesson.steps[0];

  // Not started and not the current lesson: theory is open, the tasks wait for it (design: lesson 2.3).
  if (!isCurrent && theory?.type === "theory" && !isDone(steps, theory.id)) {
    return (
      <article className="p-5 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-title text-title-md text-light-on-surface-variant">{title}</h2>
          <span className="font-mono text-label-md text-light-on-surface-variant tabular-nums">{p.done}/{p.total}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to={stepPath({ module, lesson, step: theory })}
            className="px-2.5 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low font-label text-label-sm text-light-on-surface flex items-center gap-1.5"
          >
            <span className="w-3.5 h-3.5 rounded-full border border-light-outline inline-block" />
            {t("lessons.theoryOpen", { n: 1 })}
          </Link>
          {lesson.steps.length > 1 && (
            <span className="px-2.5 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-sm text-light-on-surface-variant flex items-center gap-1.5">
              <Icon name="lock" size={14} />
              {t("lessons.tasksLocked", { n: lesson.steps.length })}
            </span>
          )}
        </div>
      </article>
    );
  }

  return (
    <article
      className={`p-5 rounded border bg-light-surface-container-lowest flex flex-col gap-3 ${isCurrent ? "border-warning" : "border-light-outline-variant"}`}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-title text-title-md text-light-on-surface">{title}</h2>
        <span className={`font-mono text-label-md tabular-nums ${isCurrent ? "text-on-warning-container" : "text-light-on-surface-variant"}`}>
          {p.done}/{p.total}
        </span>
      </div>
      <div className={`grid grid-cols-2 gap-2 ${lesson.steps.length > 6 ? "sm:grid-cols-4" : "sm:grid-cols-3"}`}>
        {lesson.steps.map((step, i) => {
          const state = states[step.id];
          const label = `${i + 1}. ${stepLabel(step, t, pick)}`;
          const cls =
            state === "current"
              ? "border-warning bg-warning-container text-on-warning-container"
              : state === "done"
                ? "border-light-outline-variant bg-light-surface-container-low text-light-on-surface"
                : state === "locked"
                  ? "border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant"
                  : "border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low";
          const inner = (
            <>
              <StepStatusDot state={state} />
              <span className="font-label text-label-sm">{label}</span>
            </>
          );
          return state === "locked" ? (
            <div key={step.id} className={`p-2.5 rounded border flex items-center gap-2 ${cls}`} aria-disabled="true">
              {inner}
            </div>
          ) : (
            <Link key={step.id} to={stepPath({ module, lesson, step })} className={`p-2.5 rounded border flex items-center gap-2 ${cls}`}>
              {inner}
            </Link>
          );
        })}
      </div>
    </article>
  );
}

function TestCard({ module }: { module: Module }) {
  const { t } = useT();
  const { steps } = useProgress();
  if (module.test.length === 0) return null;
  const open = testUnlocked(module, steps);
  const r = testResult(module, steps);
  const finished = r.answered === r.total;
  const title = t("lessons.testTitle", { n: module.number });

  const body = (
    <>
      <div className="flex items-center gap-3">
        <Icon
          name={!open ? "lock" : r.passed ? "check_circle" : "quiz"}
          className={r.passed ? "text-success" : "text-light-on-surface-variant"}
        />
        <div className="flex flex-col">
          <h3 className="font-title text-title-md text-light-on-surface">{title}</h3>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {!open
              ? t("lessons.testLocked")
              : r.passed
                ? t("lessons.testPassed", { correct: r.correct, total: r.total })
                : finished
                  ? t("lessons.testFailed", { correct: r.correct, total: r.total, needed: r.needed })
                  : t("lessons.testOpen", { total: r.total, needed: r.needed })}
          </p>
        </div>
      </div>
      {open && <Icon name="arrow_forward" size={18} className="text-light-on-surface-variant" />}
    </>
  );

  return open ? (
    <Link
      to={`/lessons/${module.id}/test`}
      className="p-5 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low flex items-center justify-between gap-4 transition-colors duration-state-change"
    >
      {body}
    </Link>
  ) : (
    <div className="p-5 rounded border border-light-outline-variant bg-light-surface-container-low flex items-center justify-between gap-4">{body}</div>
  );
}
