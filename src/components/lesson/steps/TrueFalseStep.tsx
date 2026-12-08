import { useState } from "react";
import type { TrueFalseStep as Step } from "../../../types.ts";
import { useT } from "../../../i18n/useT.ts";
import { checkTrueFalse } from "../../../logic/checkAnswer.ts";
import Feedback from "../../ui/Feedback.tsx";
import Icon from "../../ui/Icon.tsx";
import { NextButton, StageTitle, type StepProps } from "./common.tsx";
import { optionClass, resultState } from "./options.ts";

/** Верно / Неверно (design tpl-l222). The tap is the answer. */
export default function TrueFalseStep({ step, frame, answer, onNext }: StepProps<Step>) {
  const { t, pick } = useT();
  const [said, setSaid] = useState<boolean | null>(null);
  const answered = said !== null;
  const correct = answered && checkTrueFalse(step, said);

  const choose = (value: boolean) => {
    if (answered) return;
    setSaid(value);
    answer(checkTrueFalse(step, value));
  };
  const label = (value: boolean) => t(value ? "steps.tf.yes" : "steps.tf.no");

  return frame({
    action: <NextButton enabled={answered} onClick={onNext} label={t("steps.next")} />,
    meta: t("steps.tf.meta"),
    children: (
      <div className="max-w-3xl flex flex-col gap-6">
        <StageTitle kicker={t("steps.tf.kicker")}>{t("steps.tf.title")}</StageTitle>
        <div className="p-6 md:p-8 rounded border border-light-outline-variant bg-light-surface-container-low">
          <p className="font-headline text-title-lg text-light-on-surface leading-snug">«{pick(step.statement)}»</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[true, false].map((value) => (
            <button
              key={String(value)}
              type="button"
              onClick={() => choose(value)}
              disabled={answered}
              aria-pressed={said === value}
              className={`p-5 rounded border flex items-center justify-between transition-colors duration-state-change ${optionClass(resultState(value === step.answer, said === value, answered))}`}
            >
              <span className="font-headline text-title-md">{label(value)}</span>
              <Icon name={value ? "check_circle" : "cancel"} size={22} />
            </button>
          ))}
        </div>
        {answered && (
          <Feedback
            correct={correct}
            title={correct ? t(step.answer ? "steps.tf.okTrue" : "steps.tf.okFalse") : t("steps.tf.bad", { answer: label(step.answer) })}
            rule={step.rule}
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
