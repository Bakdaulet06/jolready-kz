import { Navigate, useNavigate, useParams } from "react-router-dom";
import { useProgress } from "../ProgressContext.ts";
import { useT } from "../i18n/useT.ts";
import { course } from "../data/index.ts";
import { afterLesson, gradedUnits, lessonDone, lessonEntryStep, lessonResult, retryIds, stepPath } from "../logic/progress.ts";
import { moduleScore, moduleScoreBefore, runStart } from "../logic/readiness.ts";
import Button from "../components/ui/Button.tsx";

/** "Урок N пройден" (design tpl-lessons, view "complete"): result, readiness before → after, retry mistakes, go on. */
export default function LessonDone() {
  const { moduleId, lessonId } = useParams();
  const navigate = useNavigate();
  const { t, pick } = useT();
  const { steps, attempts, clearSteps } = useProgress();

  const module = course.modules.find((m) => m.id === moduleId);
  const lesson = module?.lessons.find((l) => l.id === lessonId);
  if (!module) return <Navigate to="/lessons" replace />;
  if (!lesson) return <Navigate to={`/lessons/${module.id}`} replace />;
  if (!lessonDone(lesson, steps)) {
    const entry = lessonEntryStep(lesson, steps);
    return <Navigate to={entry ? stepPath({ module, lesson, step: entry }) : `/lessons/${module.id}`} replace />;
  }

  const result = lessonResult(lesson, steps);
  const start = runStart(attempts, lesson.steps.flatMap(gradedUnits));
  const after = moduleScore(attempts, module.id);
  const before = start === undefined ? after : moduleScoreBefore(attempts, module.id, start);
  const next = afterLesson(module, lesson, steps);
  const nextLabel = { lesson: "lessonDone.nextLesson", test: "lessonDone.toTest", module: "lessonDone.toModule" }[next.kind];

  const repeat = () => {
    const first = lesson.steps.find((s) => result.wrongSteps.includes(s.id));
    if (!first) return;
    clearSteps(retryIds(lesson, result.wrongSteps));
    navigate(stepPath({ module, lesson, step: first }));
  };

  return (
    <div className="max-w-xl w-full mx-auto px-4 md:px-8 py-12 flex flex-col gap-6">
      <div className="p-6 md:p-8 rounded border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-label-sm text-light-on-surface-variant">{t("lessonDone.kicker", { n: lesson.number })}</span>
          <h1 className="font-headline text-headline-lg text-light-on-surface">{t("lessonDone.title", { n: lesson.number })}</h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant">{t("lessonDone.result")}</span>
            <span className="font-mono text-headline-md text-light-on-surface tabular-nums">
              {t("lessonDone.resultValue", { c: result.correct, t: result.total })}
            </span>
          </div>
          <div className="p-4 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant">{pick(module.title)}</span>
            <span className="font-mono text-headline-md text-light-on-surface tabular-nums">
              {before}% → {after}%
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          {result.wrongSteps.length > 0 && (
            <Button variant="secondary" className="flex-1 py-3" onClick={repeat}>
              {t("lessonDone.repeat", { n: result.wrong })}
            </Button>
          )}
          <Button className="flex-1 py-3" to={next.path}>
            {t(nextLabel)}
          </Button>
        </div>
      </div>
    </div>
  );
}
