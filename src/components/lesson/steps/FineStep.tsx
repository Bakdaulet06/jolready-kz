import { useState } from "react";
import type { FineStep as Step } from "../../../types.ts";
import { useT } from "../../../i18n/useT.ts";
import { checkFine } from "../../../logic/checkAnswer.ts";
import { formatKzt } from "../../../logic/money.ts";
import Feedback from "../../ui/Feedback.tsx";
import { NextButton, StageTitle, type StepProps } from "./common.tsx";
import { optionClass, resultState } from "./options.ts";

/** Сколько штраф? (design tpl-l226): the tap on an amount is the answer. Tenge come from MRP_KZT. */
export default function FineStep({ step, frame, answer, onNext }: StepProps<Step>) {
  const { t, pick } = useT();
  const [chosen, setChosen] = useState<number | null>(null);
  const answered = chosen !== null;
  const correct = answered && checkFine(step, chosen);

  const choose = (mrp: number) => {
    if (answered) return;
    setChosen(mrp);
    answer(checkFine(step, mrp));
  };

  return frame({
    action: <NextButton enabled={answered} onClick={onNext} label={t("steps.next")} />,
    meta: t("steps.fine.meta"),
    children: (
      <div className="max-w-3xl flex flex-col gap-6">
        <StageTitle kicker={t("steps.fine.kicker")}>{t("steps.fine.title")}</StageTitle>
        <div className="p-6 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-2">
          <span className="font-mono text-label-sm text-light-on-surface-variant">{t("steps.fine.violation")}</span>
          <p className="font-headline text-title-lg text-light-on-surface">{pick(step.violation)}</p>
        </div>
        <div className={`grid grid-cols-1 gap-4 ${step.optionsMrp.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
          {step.optionsMrp.map((mrp) => (
            <button
              key={mrp}
              type="button"
              disabled={answered}
              onClick={() => choose(mrp)}
              className={`p-5 rounded border flex flex-col items-start gap-1 transition-colors duration-state-change ${optionClass(resultState(mrp === step.correctMrp, mrp === chosen, answered))}`}
            >
              <span className="font-mono text-headline-md tabular-nums">{t("money.mrp", { n: mrp })}</span>
              <span className="font-mono text-label-sm tabular-nums opacity-80">{formatKzt(mrp)}</span>
            </button>
          ))}
        </div>
        {answered && (
          <Feedback
            correct={correct}
            title={
              correct
                ? t("steps.fine.ok", { mrp: step.correctMrp, kzt: formatKzt(step.correctMrp) })
                : t("steps.fine.bad", { mrp: step.correctMrp })
            }
            rule={step.article}
          >
            <p>{pick(step.explanation)}</p>
          </Feedback>
        )}
        <div className="flex justify-end pt-2">
          <NextButton enabled={answered} onClick={onNext} label={t("steps.next")} />
        </div>
      </div>
    ),
  });
}
