import { useState } from "react";
import type { McqStep as Step } from "../../../types.ts";
import { useT } from "../../../i18n/useT.ts";
import { checkMcq } from "../../../logic/checkAnswer.ts";
import Button from "../../ui/Button.tsx";
import Feedback from "../../ui/Feedback.tsx";
import { NextButton, StageTitle, type StepProps } from "./common.tsx";
import { optionClass, resultState } from "./options.ts";

const LETTERS = "ABCDEFGH";

/** Выбор ответа (design tpl-l224): pick an option, then "Проверить ответ". */
export default function McqStep({ step, frame, answer, onNext }: StepProps<Step>) {
  const { t, pick } = useT();
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const correct = checked && selected !== null && checkMcq(step, selected);

  const check = () => {
    if (selected === null || checked) return;
    setChecked(true);
    answer(checkMcq(step, selected));
  };
  const letter = LETTERS[step.correct] ?? String(step.correct + 1);

  const mainButton = checked ? (
    <NextButton enabled onClick={onNext} label={t("steps.next")} />
  ) : (
    <Button size="md" onClick={check} disabled={selected === null}>
      {t("steps.mcq.check")}
    </Button>
  );

  return frame({
    action: mainButton,
    meta: t("steps.mcq.meta"),
    children: (
      <div className="max-w-3xl flex flex-col gap-6">
        <StageTitle kicker={t("steps.mcq.kicker")}>{pick(step.question)}</StageTitle>
        <div className="flex flex-col gap-3" role="radiogroup">
          {step.options.map((option, i) => (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={selected === i}
              disabled={checked}
              onClick={() => setSelected(i)}
              className={`p-4 rounded border flex items-center gap-4 text-left transition-colors duration-state-change ${optionClass(resultState(i === step.correct, i === selected, checked, i === selected))}`}
            >
              <span className="w-8 h-8 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-mono text-label-md flex items-center justify-center shrink-0">
                {LETTERS[i]}
              </span>
              <span className="font-body text-body-md">{pick(option)}</span>
            </button>
          ))}
        </div>
        {checked && (
          <Feedback
            correct={correct}
            title={correct ? t("steps.mcq.ok", { letter }) : t("steps.mcq.bad", { letter })}
            rule={step.rule}
            fineId={step.fineId}
          >
            <p>{pick(step.explanation)}</p>
          </Feedback>
        )}
        <div className="flex justify-end pt-2">{mainButton}</div>
      </div>
    ),
  });
}
