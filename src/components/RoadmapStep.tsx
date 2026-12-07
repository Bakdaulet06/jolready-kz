import { Link } from "react-router-dom";
import type { RoadmapStep as Step } from "../logic/roadmap.ts";
import type { Lesson } from "../types.ts";
import { useT } from "../i18n/useT.ts";
import Check from "./ui/Check.tsx";
import Tag from "./ui/Tag.tsx";

/** One row inside the current stage. Every row is a link: nothing is locked. */
export default function RoadmapStep({ step, lesson }: { step: Step; lesson?: Lesson }) {
  const { t, pick } = useT();
  const current = step.status === "current";

  let title: string;
  let meta: string;
  let real = false;
  if (step.kind === "lesson") {
    title = t("step.lesson", { title: pick(lesson?.title) });
    meta = t("step.minutes", { n: step.minutes });
  } else if (step.kind === "quiz") {
    title = t("step.quiz");
    meta = step.answered > 0 ? t("step.quizScore", { c: step.correct, t: step.total }) : t("step.quizCount", { n: step.total });
  } else {
    title = t("step.scenario", { title: pick(step.scenario.title) });
    real = !!step.scenario.real;
    meta = step.scenario.real ? pick(step.scenario.real.place) : t(`scenarioType.${step.scenario.type}`);
  }

  return (
    <Link
      to={step.to}
      aria-current={current ? "step" : undefined}
      className={`flex items-center gap-3.5 px-4 py-[13px] border-t border-line first:border-t-0 text-[15px] ${
        current ? "bg-step-now" : "hover:bg-soft"
      }`}
    >
      <span
        className={`w-5 h-5 rounded-full border-2 flex-none grid place-items-center ${
          step.status === "done" ? "bg-ink border-ink" : current ? "bg-accent border-ink" : "border-[#CFCFCB]"
        }`}
      >
        {step.status === "done" && <Check size={10} />}
      </span>
      <span className="min-w-0">
        {current ? <b>{title}</b> : title}
        {real && <Tag>{t("scenarios.realTag")}</Tag>}
      </span>
      <span className="hidden sm:inline ml-auto text-[13px] text-muted num whitespace-nowrap">{meta}</span>
      {current && <span className="hidden sm:inline ml-3 text-sm font-semibold whitespace-nowrap">{t("step.start")}</span>}
    </Link>
  );
}
