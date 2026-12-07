import type { RoadmapStage as Stage } from "../logic/roadmap.ts";
import { useT } from "../i18n/useT.ts";
import RoadmapStep from "./RoadmapStep.tsx";
import Button from "./ui/Button.tsx";
import Check from "./ui/Check.tsx";

type Props = { stage: Stage; number: number; isLast: boolean };

/** One topic on the path: numbered dot, connector line, title + %, then steps (current) or a summary line. */
export default function RoadmapStage({ stage, number, isLast }: Props) {
  const { t, pick, plural } = useT();
  const { status, steps } = stage;
  const quiz = steps.find((s) => s.kind === "quiz");
  const scenarioSteps = steps.filter((s) => s.kind === "scenario");
  const currentStep = steps.find((s) => s.status === "current");

  // Done → "…— пройдено"; started but not current → the numbers so far; untouched → what's inside.
  const counts = {
    c: quiz?.kind === "quiz" ? quiz.correct : 0,
    t: quiz?.kind === "quiz" ? quiz.total : 0,
    s: scenarioSteps.filter((s) => s.status === "done").length,
    st: scenarioSteps.length,
  };
  const started = steps.some((s) => s.status === "done") || (quiz?.kind === "quiz" && quiz.answered > 0);
  const summary =
    status === "done"
      ? t("stage.summaryDone", counts)
      : started
        ? t("stage.summaryProgress", counts)
        : t("stage.summaryTodo", { scenarios: plural("scenariosCount", scenarioSteps.length) });

  const dot =
    status === "done"
      ? "bg-ink border-ink text-white"
      : status === "current"
        ? "bg-white border-ink text-ink ring-4 ring-accent"
        : "bg-white border-line text-muted";

  return (
    <li className="relative pl-12 sm:pl-14 pb-7">
      {!isLast && (
        <span aria-hidden className={`absolute left-[17px] top-9 bottom-0 w-0.5 ${status === "done" ? "bg-ink" : "bg-line"}`} />
      )}
      <span className={`absolute left-0 top-0 w-9 h-9 rounded-full border-2 grid place-items-center font-bold text-sm ${dot}`}>
        {status === "done" ? <Check /> : number}
      </span>

      <div className="flex items-baseline gap-3 min-h-9 pt-1.5">
        <b className={`text-lg ${status === "later" ? "text-muted" : ""}`}>{pick(stage.topic.title)}</b>
        <span className="sr-only">{t(`stage.${status}`)}</span>
        <span className="ml-auto text-sm text-muted num">{stage.score}%</span>
      </div>

      {status === "current" ? (
        <>
          <div className="mt-2.5 border border-line rounded-box overflow-hidden">
            {steps.map((step) => (
              <RoadmapStep key={step.to} step={step} lesson={stage.lesson} />
            ))}
          </div>
          {currentStep && (
            <Button variant="accent" full to={currentStep.to} className="mt-3 sm:hidden">
              {t("dashboard.continue")}
            </Button>
          )}
        </>
      ) : (
        <p className="text-sm text-muted mt-1">{summary}</p>
      )}
    </li>
  );
}
