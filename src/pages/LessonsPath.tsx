import { Link } from "react-router-dom";
import { useProgress } from "../ProgressContext.ts";
import { useT } from "../i18n/useT.ts";
import { course } from "../data/index.ts";
import {
  currentStep, lessonEntryStep, lessonProgress, lessonState, moduleLessonsDone, moduleStates, moduleStepProgress, stepPath,
} from "../logic/progress.ts";
import { READY_THRESHOLD, moduleScores, overallReadiness } from "../logic/readiness.ts";
import Button from "../components/ui/Button.tsx";
import Icon from "../components/ui/Icon.tsx";
import ProgressBar from "../components/ui/ProgressBar.tsx";
import StepStatusDot from "../components/ui/StepStatusDot.tsx";
import type { Module } from "../types.ts";

/** «Уроки»: the vertical path of modules (design tpl-lessons, view "path"). */
export default function LessonsPath() {
  const { t, plural, pick } = useT();
  const { steps, attempts } = useProgress();
  const ids = course.modules.map((m) => m.id);
  const states = moduleStates(course, steps);
  const current = currentStep(course, steps);
  const readiness = overallReadiness(moduleScores(attempts, ids), ids);
  const mockOpen = readiness >= READY_THRESHOLD;

  const lessonsCount = (m: Module) => plural("lessons.lessonsOf", m.lessons.length, { done: moduleLessonsDone(m, steps) });

  return (
    <div className="max-w-3xl w-full mx-auto px-4 md:px-8 py-8 flex flex-col gap-8">
      <header className="flex flex-col gap-1 pb-4 border-b border-light-outline-variant">
        <h1 className="font-headline text-headline-lg text-light-on-surface">{t("pages.lessons")}</h1>
        <p className="font-body text-body-md text-light-on-surface-variant">{plural("lessons.modulesCount", course.modules.length)}</p>
      </header>

      <div className="relative flex flex-col gap-6 pl-4">
        <div className="absolute left-7 top-4 bottom-8 w-px bg-light-outline-variant" aria-hidden="true" />

        {course.modules.map((m) => {
          const state = states[m.id];
          const percent = moduleStepProgress(m, steps).percent;

          if (state === "current") {
            return (
              <div key={m.id} className="relative flex items-start gap-5">
                <div className="z-10 mt-1" aria-label={t("lessons.currentModule")}>
                  <StepStatusDot state="current" size="lg" />
                </div>
                <article className="flex-1 min-w-0 p-5 rounded border border-warning bg-light-surface-container-lowest flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="font-mono text-label-sm text-on-warning-container">{t("lessons.moduleCurrent", { n: m.number })}</span>
                      <h2 className="font-title text-title-lg text-light-on-surface">{pick(m.title)}</h2>
                    </div>
                    <span className="font-mono text-label-md text-light-on-surface tabular-nums shrink-0">{lessonsCount(m)}</span>
                  </div>
                  <ProgressBar value={percent} tone="warning" label={pick(m.title)} />

                  <div className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant">
                    {m.lessons.map((l) => {
                      const ls = lessonState(l, steps, current);
                      const p = lessonProgress(l, steps);
                      const entry = lessonEntryStep(l, steps);
                      const row =
                        ls === "current"
                          ? "border-warning bg-warning-container text-on-warning-container"
                          : ls === "done"
                            ? "border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container text-light-on-surface"
                            : "border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low text-light-on-surface-variant";
                      return (
                        <Link
                          key={l.id}
                          to={entry ? stepPath({ module: m, lesson: l, step: entry }) : `/lessons/${m.id}`}
                          className={`p-3 rounded border flex items-center justify-between gap-3 transition-colors duration-state-change ${row}`}
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <StepStatusDot state={ls} size="md" />
                            <span className="font-label text-label-md">
                              {l.number} {pick(l.title)}
                            </span>
                          </span>
                          <span className="font-mono text-label-sm tabular-nums shrink-0">
                            {p.done}/{p.total}
                          </span>
                        </Link>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <Link to={`/lessons/${m.id}`} className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface">
                      {t("lessons.allLessons")}
                    </Link>
                    {current && <Button to={stepPath(current)}>{t("lessons.continue")}</Button>}
                  </div>
                </article>
              </div>
            );
          }

          const done = state === "done";
          return (
            <div key={m.id} className="relative flex items-start gap-5">
              <div className="z-10 mt-1">
                <StepStatusDot state={done ? "done" : "open"} size="lg" />
              </div>
              <Link
                to={`/lessons/${m.id}`}
                className="flex-1 min-w-0 p-5 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low flex flex-col gap-3 transition-colors duration-state-change"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="font-mono text-label-sm text-light-on-surface-variant">{t("lessons.module", { n: m.number })}</span>
                    <h2 className="font-title text-title-md text-light-on-surface">{pick(m.title)}</h2>
                  </div>
                  <span className="font-mono text-label-md text-light-on-surface-variant tabular-nums shrink-0">{lessonsCount(m)}</span>
                </div>
                <ProgressBar value={percent} label={pick(m.title)} />
              </Link>
            </div>
          );
        })}

        {/* End of the path: the mock exam, open at readiness ≥ 75 %. */}
        <div className="relative flex items-start gap-5">
          <div className="w-6 h-6 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant flex items-center justify-center shrink-0 z-10 mt-1">
            <Icon name={mockOpen ? "lock_open" : "lock"} size={14} />
          </div>
          <div className="flex-1 min-w-0 p-5 rounded border border-light-outline-variant bg-light-surface-container-low flex items-center justify-between gap-4">
            <div className="flex flex-col gap-0.5">
              <h2 className="font-title text-title-md text-light-on-surface">{t("lessons.mockExam")}</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {t(mockOpen ? "lessons.mockOpen" : "lessons.mockLocked", { n: READY_THRESHOLD })}
              </p>
            </div>
            <span className="font-mono text-label-md text-light-on-surface-variant tabular-nums shrink-0">
              {readiness}% / {READY_THRESHOLD}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
