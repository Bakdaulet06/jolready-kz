import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useT } from "../../i18n/useT.ts";
import { stepPosition } from "../../logic/progress.ts";
import Icon from "../ui/Icon.tsx";
import StepOutline from "./StepOutline.tsx";
import { stepLabel } from "./stepLabel.ts";
import { STEP_ICONS } from "./stepIcons.ts";
import type { Lesson, Module, Step } from "../../types.ts";

type Props = {
  module: Module;
  lesson: Lesson;
  step: Step;
  /** The header's primary button ("К заданиям →", "Далее →"); each step type decides. */
  action?: ReactNode;
  /** Right side of the stage bar ("Карточка 1 / 3", "Вопрос 2 / 5"). */
  meta?: ReactNode;
  children: ReactNode;
};

/** Step screen frame (design tpl-l221 … tpl-l228): module header, outline pane, and the stage. */
export default function StepLayout({ module, lesson, step, action, meta, children }: Props) {
  const { t, pick } = useT();
  const pos = stepPosition(lesson, step.id);
  return (
    <div className="flex-1 min-w-0 flex flex-col">
      <header className="px-4 md:px-6 py-4 border-b border-light-outline-variant bg-light-surface-container-lowest flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <Link
            to={`/lessons/${module.id}`}
            className="px-3 py-1.5 rounded border border-light-outline-variant hover:bg-light-surface-container-low font-label text-label-md text-light-on-surface flex items-center gap-1.5 shrink-0"
          >
            <Icon name="arrow_back" size={18} />
            <span>{t("lessons.module", { n: module.number })}</span>
          </Link>
          <div className="flex flex-col min-w-0">
            <span className="font-mono text-label-sm text-light-on-surface-variant">
              {t("lessons.module", { n: module.number })}
              {module.caption && ` · ${pick(module.caption)}`}
            </span>
            <h1 className="font-headline text-title-lg text-light-on-surface">{pick(module.title)}</h1>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="font-label text-label-sm text-light-on-surface-variant">{t("stepPage.progress")}</span>
            <span className="font-mono text-title-md text-light-on-surface tabular-nums">{pos.percent}%</span>
          </div>
          {action}
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        <StepOutline module={module} lesson={lesson} step={step} />
        <main className="flex-1 min-w-0 flex flex-col bg-light-surface-container-lowest">
          <div className="px-4 md:px-8 py-3 border-b border-light-outline-variant bg-light-surface-container-low flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 font-label text-label-sm text-light-on-surface-variant min-w-0">
              <Icon name={STEP_ICONS[step.type]} size={16} />
              <span>
                {lesson.number} {pick(lesson.title)} · {step.id} {stepLabel(step, t, pick)}
              </span>
            </div>
            {meta && (
              <div className="flex items-center justify-end gap-2 font-mono text-label-sm text-light-on-surface-variant text-right sm:shrink-0">{meta}</div>
            )}
          </div>
          <div className="flex-1 p-4 md:p-8 max-w-4xl w-full flex flex-col gap-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
