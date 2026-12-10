import { Link } from "react-router-dom";
import { useProgress } from "../ProgressContext.ts";
import { useT } from "../i18n/useT.ts";
import { course, scenarios } from "../data/index.ts";
import { currentStep, isDone, moduleStepProgress, stepPath, testResult, type StepRef } from "../logic/progress.ts";
import { READY_THRESHOLD, moduleScores, overallReadiness, readinessTone } from "../logic/readiness.ts";
import { situationList } from "../logic/situations.ts";
import Button from "../components/ui/Button.tsx";
import Icon from "../components/ui/Icon.tsx";
import ProgressBar from "../components/ui/ProgressBar.tsx";

/** Greeting by the hour of the day. */
function greetingKey(hour: number): string {
  if (hour >= 5 && hour < 12) return "home.greeting.morning";
  if (hour >= 12 && hour < 18) return "home.greeting.day";
  if (hour >= 18 && hour < 23) return "home.greeting.evening";
  return "home.greeting.night";
}

const TONE_BAR = { success: "success", warning: "warning", error: "error", neutral: "ink" } as const;

/** Главная (design tpl-home): readiness, "Продолжить", progress per module, quick links. */
export default function Home() {
  const { t, plural } = useT();
  const { steps, attempts } = useProgress();
  const ids = course.modules.map((m) => m.id);
  const readiness = overallReadiness(moduleScores(attempts, ids), ids);
  const tone = readinessTone(readiness, attempts.some((a) => !a.retry && ids.includes(a.moduleId)));
  const current = currentStep(course, steps);
  const situationsCount = situationList(course, scenarios).items.length;

  return (
    <div className="max-w-5xl w-full mx-auto px-4 md:px-8 py-8 flex flex-col gap-6">
      <header className="flex flex-col gap-1 pb-5 border-b border-light-outline-variant">
        <h1 className="font-headline text-headline-lg text-light-on-surface">{t(greetingKey(new Date().getHours()))}</h1>
        <p className="font-body text-body-md text-light-on-surface-variant">{t("home.subtitle")}</p>
      </header>

      <div className="grid grid-cols-12 gap-4 items-stretch">
        <section className="col-span-12 lg:col-span-5 p-6 rounded border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-3">
          <span className="font-label text-label-sm text-light-on-surface-variant">{t("home.readiness")}</span>
          <span className="font-mono text-mono-lg text-light-on-surface tabular-nums" style={{ fontSize: 56, lineHeight: "60px" }}>
            {readiness}%
          </span>
          <ProgressBar value={readiness} tone={TONE_BAR[tone]} size="md" label={t("home.readiness")} />
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {t(readiness >= READY_THRESHOLD ? "home.readinessOpen" : "home.readinessNeed", { n: READY_THRESHOLD })}
          </p>
        </section>

        <ContinueCard current={current} />
      </div>

      <section className="p-5 rounded border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3 pb-2">
          <h2 className="font-title text-title-md text-light-on-surface">{t("home.modules")}</h2>
          <Link to="/lessons" className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface">
            {t("home.allLessons")}
          </Link>
        </div>
        {course.modules.map((m) => {
          const { percent } = moduleStepProgress(m, steps);
          const barTone = percent >= 100 ? "success" : percent > 0 ? "warning" : "ink";
          return <ModuleRow key={m.id} id={m.id} number={m.number} title={m.title} percent={percent} tone={barTone} />;
        })}
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <QuickLink to="/situations" icon="alt_route" title={t("nav.situations")} text={plural("home.situationsText", situationsCount)} />
        <QuickLink to="/builder" icon="edit_road" title={t("nav.builder")} text={t("home.builderText")} />
        <QuickLink to="/ref" icon="menu_book" title={t("nav.ref")} text={t("home.refText")} />
      </div>
    </div>
  );
}

function ContinueCard({ current }: { current: StepRef | null }) {
  const { t, pick } = useT();
  const { steps } = useProgress();
  const box = "col-span-12 lg:col-span-7 p-6 rounded border bg-light-surface-container-lowest flex flex-col justify-between gap-4";

  if (!current) {
    return (
      <section className={`${box} border-light-outline-variant`}>
        <div className="flex flex-col gap-1">
          <h2 className="font-headline text-headline-md text-light-on-surface">{t("home.allDoneTitle")}</h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">{t("home.allDoneText")}</p>
        </div>
        <Button to="/ref" className="self-start">
          {t("nav.ref")}
        </Button>
      </section>
    );
  }

  const { module, lesson, step } = current;
  let title: string;
  let meta: string;
  if (lesson) {
    title = t("home.continueLesson", { n: lesson.number, type: t(`stepTypes.${step.type}`) });
    meta = t("home.continueMeta", {
      n: module.number,
      title: pick(module.title),
      i: lesson.steps.findIndex((s) => s.id === step.id) + 1,
      total: lesson.steps.length,
    });
  } else {
    const r = testResult(module, steps);
    title = t("home.continueTest", { n: module.number });
    meta = t("home.continueTestMeta", { n: module.number, title: pick(module.title), info: t("moduleTest.info", { total: r.total, needed: r.needed }) });
  }

  return (
    <section className={`${box} border-warning`}>
      <div className="flex flex-col gap-1">
        <span className="font-label text-label-sm text-on-warning-container">{t("home.continue")}</span>
        <h2 className="font-headline text-headline-md text-light-on-surface">{title}</h2>
        <p className="font-body text-body-sm text-light-on-surface-variant">{meta}</p>
      </div>
      {lesson && (
        <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${lesson.steps.length}, minmax(0, 1fr))` }} aria-hidden="true">
          {lesson.steps.map((s) => (
            <span
              key={s.id}
              className={`h-2 rounded ${
                s.id === step.id
                  ? "bg-warning"
                  : isDone(steps, s.id)
                    ? "bg-light-on-surface"
                    : "bg-light-surface-container-low border border-light-outline-variant"
              }`}
            />
          ))}
        </div>
      )}
      <Button to={stepPath(current)} className="self-start">
        {t("home.continueButton")}
      </Button>
    </section>
  );
}

function ModuleRow({ id, number, title, percent, tone }: { id: string; number: number; title: { ru: string; kz: string }; percent: number; tone: "success" | "warning" | "ink" }) {
  const { t, pick } = useT();
  return (
    <Link
      to={`/lessons/${id}`}
      className="w-full p-3 rounded hover:bg-light-surface-container-low flex flex-wrap sm:flex-nowrap items-center gap-x-4 gap-y-2 transition-colors duration-state-change"
    >
      <span className="font-mono text-label-sm text-light-on-surface-variant w-20 shrink-0">{t("lessons.module", { n: number })}</span>
      <span className="font-label text-label-md text-light-on-surface flex-1 min-w-0">{pick(title)}</span>
      <span className="w-full sm:w-40 shrink-0">
        <ProgressBar value={percent} tone={tone} label={pick(title)} />
      </span>
      <span className="font-mono text-label-sm text-light-on-surface tabular-nums w-10 text-right shrink-0 hidden sm:inline">{percent}%</span>
    </Link>
  );
}

function QuickLink({ to, icon, title, text }: { to: string; icon: string; title: string; text: string }) {
  return (
    <Link
      to={to}
      className="p-5 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low text-left flex flex-col gap-3 transition-colors duration-state-change"
    >
      <span className="w-10 h-10 rounded border border-light-outline-variant bg-light-surface-container-low flex items-center justify-center">
        <Icon name={icon} size={22} />
      </span>
      <span className="font-title text-title-md text-light-on-surface">{title}</span>
      <span className="font-body text-body-sm text-light-on-surface-variant">{text}</span>
    </Link>
  );
}
