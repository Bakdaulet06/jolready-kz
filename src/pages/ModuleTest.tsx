import { useState, type ReactNode } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useProgress } from "../ProgressContext.ts";
import { useT } from "../i18n/useT.ts";
import { course } from "../data/index.ts";
import { isDone, testResult, testUnlocked, stepWeight } from "../logic/progress.ts";
import StepView from "../components/lesson/steps/StepView.tsx";
import type { AnswerOptions, FrameProps } from "../components/lesson/steps/common.tsx";
import Button from "../components/ui/Button.tsx";
import Icon from "../components/ui/Icon.tsx";
import type { Module, Step } from "../types.ts";

/**
 * Контрольная по модулю (design tpl-lessons, view "exam"): closed until every lesson is done;
 * then 10 steps one by one (the same step components as the lessons); pass = 7 of 10.
 */
export default function ModuleTest() {
  const { moduleId } = useParams();
  const { t, pick } = useT();
  const { steps, clearSteps } = useProgress();
  const [current, setCurrent] = useState<string | null>(null);

  const module = course.modules.find((m) => m.id === moduleId);
  if (!module || module.test.length === 0) return <Navigate to={module ? `/lessons/${module.id}` : "/lessons"} replace />;

  const back = (
    <Link to={`/lessons/${module.id}`} className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface flex items-center gap-1.5">
      <Icon name="arrow_back" size={18} />
      <span>{t("lessons.module", { n: module.number })}</span>
    </Link>
  );

  const step = current ? module.test.find((s) => s.id === current) : undefined;
  if (step) {
    const onNext = () => {
      const i = module.test.findIndex((s) => s.id === step.id);
      const open = (s: Step) => s.id !== step.id && !isDone(steps, s.id);
      const next = module.test.slice(i + 1).find(open) ?? module.test.slice(0, i).find(open);
      setCurrent(next?.id ?? null);
    };
    return <TestStep key={step.id} module={module} step={step} back={back} onNext={onNext} />;
  }

  const r = testResult(module, steps);
  const start = () => {
    if (r.answered === r.total) clearSteps(module.test.map((s) => s.id));
    const first = r.answered === r.total ? module.test[0] : module.test.find((s) => !isDone(steps, s.id));
    setCurrent(first?.id ?? null);
  };
  const nextModule = course.modules[course.modules.findIndex((m) => m.id === module.id) + 1];

  return (
    <div className="max-w-2xl w-full mx-auto px-4 md:px-8 py-8 flex flex-col gap-6">
      <div className="flex items-center justify-between pb-4 border-b border-light-outline-variant">{back}</div>
      <div className="p-6 md:p-8 rounded border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-5">
        {!testUnlocked(module, steps) ? (
          <>
            <div className="flex items-center gap-3">
              <Icon name="lock" size={24} className="text-light-on-surface-variant" />
              <h1 className="font-headline text-headline-md text-light-on-surface">{t("moduleTest.lockedTitle")}</h1>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">{t("moduleTest.lockedText")}</p>
            <Button variant="secondary" size="md" className="self-start" to={`/lessons/${module.id}`}>
              {t("moduleTest.backToLessons")}
            </Button>
          </>
        ) : r.answered < r.total ? (
          <>
            <h1 className="font-headline text-headline-lg text-light-on-surface">{t("moduleTest.title", { n: module.number })}</h1>
            <p className="font-body text-body-md text-light-on-surface-variant">{t("moduleTest.info", { total: r.total, needed: r.needed })}</p>
            <Button className="self-start px-6 py-3" onClick={start}>
              {r.answered === 0 ? t("moduleTest.start") : t("moduleTest.continue", { done: r.answered, total: r.total })}
            </Button>
          </>
        ) : r.passed ? (
          <>
            <div className="p-4 rounded border border-success bg-success-container text-on-success-container">
              <h1 className="font-headline text-headline-md">{t("moduleTest.passTitle", { c: r.correct, t: r.total })}</h1>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {t("moduleTest.passText", { n: module.number, title: pick(module.title) })}
              {nextModule && ` ${t("moduleTest.nextOpen", { n: nextModule.number })}`}
            </p>
            <Button className="self-start px-6 py-3" to={nextModule ? `/lessons/${nextModule.id}` : "/lessons"}>
              {nextModule ? t("moduleTest.nextModule") : t("moduleTest.toLessons")}
            </Button>
          </>
        ) : (
          <>
            <div className="p-4 rounded border border-light-error bg-light-error-container text-light-on-error-container">
              <h1 className="font-headline text-headline-md">{t("moduleTest.failTitle", { c: r.correct, t: r.total, needed: r.needed })}</h1>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">{t("moduleTest.failText")}</p>
            <Button className="self-start px-6 py-3" onClick={start}>
              {t("moduleTest.retry")}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

/** One test step in a light frame: back link, "Задание k / 10", the step's button, and a progress strip. */
function TestStep({ module, step, back, onNext }: { module: Module; step: Step; back: ReactNode; onNext: () => void }) {
  const { t } = useT();
  const { steps, answerStep, completeStep } = useProgress();
  const [doneBefore] = useState(() => isDone(steps, step.id));
  const index = module.test.findIndex((s) => s.id === step.id);

  const answer = (correct: boolean, options: AnswerOptions = {}) =>
    answerStep({
      stepId: options.unitId ?? step.id,
      moduleId: module.id,
      weight: options.unitId ? 1 : stepWeight(step),
      correct,
      retry: doneBefore || !!options.retry,
    });

  // The step's own counter ("Вопрос 1 из 1") is left out: "Задание k / 10" says it.
  const frame = ({ action, children }: FrameProps) => (
    <div className="max-w-5xl w-full mx-auto px-4 md:px-8 py-8 flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-light-outline-variant">
        {back}
        <div className="flex items-center gap-4">
          <span className="font-mono text-title-md text-light-on-surface tabular-nums">
            {t("moduleTest.task", { n: index + 1, total: module.test.length })}
          </span>
          {action}
        </div>
      </div>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${module.test.length}, minmax(0, 1fr))` }} aria-hidden="true">
        {module.test.map((s) => (
          <div
            key={s.id}
            className={`h-1.5 rounded-full ${
              s.id === step.id ? "bg-warning" : isDone(steps, s.id) ? "bg-light-on-surface" : "bg-light-surface-container-low border border-light-outline-variant"
            }`}
          />
        ))}
      </div>
      {children}
    </div>
  );

  return <StepView step={step} frame={frame} answer={answer} complete={() => completeStep(step.id)} onNext={onNext} />;
}
