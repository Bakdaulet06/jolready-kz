import { useState } from "react";
import type { FinalRoundStep as Step, QuickQuestion } from "../../../types.ts";
import { useT } from "../../../i18n/useT.ts";
import { checkMcq, checkTrueFalse } from "../../../logic/checkAnswer.ts";
import Button from "../../ui/Button.tsx";
import { type StepProps } from "./common.tsx";
import { optionClass, resultState } from "./options.ts";

/** Options of a quick question: the mcq options, or Верно / Неверно. Index of the right one. */
function optionsOf(q: QuickQuestion, yes: string, no: string, pick: (l: { ru: string; kz: string }) => string) {
  if (q.type === "mcq") return { labels: q.options.map(pick), right: q.correct };
  return { labels: [yes, no], right: q.answer ? 0 : 1 };
}

/**
 * Финальный раунд (design tpl-l228): quick questions one by one, each answered with one tap and
 * recorded on its own id; "Завершить урок" marks the round done.
 */
export default function FinalRoundStep({ step, frame, answer, complete, onNext }: StepProps<Step>) {
  const { t, pick } = useT();
  const [index, setIndex] = useState(0);
  const [picks, setPicks] = useState<(number | null)[]>(() => step.questions.map(() => null));
  const total = step.questions.length;
  const q = step.questions[index];
  const picked = picks[index];
  const answered = picked !== null && picked !== undefined;
  const last = index >= total - 1;
  const { labels, right } = q ? optionsOf(q, t("steps.tf.yes"), t("steps.tf.no"), pick) : { labels: [], right: -1 };

  const score = step.questions.filter((question, i) => {
    const p = picks[i];
    if (p === null || p === undefined) return false;
    return question.type === "mcq" ? checkMcq(question, p) : checkTrueFalse(question, p === 0);
  }).length;

  const choose = (i: number) => {
    if (!q || answered) return;
    setPicks((all) => all.map((v, k) => (k === index ? i : v)));
    answer(q.type === "mcq" ? checkMcq(q, i) : checkTrueFalse(q, i === 0), { unitId: q.id });
  };
  const next = () => {
    if (last) {
      complete();
      onNext();
    } else setIndex((i) => i + 1);
  };

  const nextButton = (
    <Button size="md" onClick={next} disabled={!answered}>
      {last ? t("steps.final.finish") : t("steps.final.nextQ")}
    </Button>
  );

  return frame({
    action: nextButton,
    meta: (
      <span className="text-light-on-surface tabular-nums">
        {index + 1} / {total}
      </span>
    ),
    children: q && (
      <div className="max-w-3xl flex flex-col gap-6">
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }} aria-hidden="true">
          {step.questions.map((question, i) => (
            <div
              key={question.id}
              className={`h-1.5 rounded-full ${i <= index ? "bg-warning" : "bg-light-surface-container-low border border-light-outline-variant"}`}
            />
          ))}
        </div>

        <div className="flex flex-col gap-2">
          <span className="font-mono text-label-sm text-light-on-surface-variant">{t(q.type === "mcq" ? "steps.final.mcq" : "steps.final.tf")}</span>
          <h2 className="font-headline text-headline-md text-light-on-surface">{pick(q.type === "mcq" ? q.question : q.statement)}</h2>
        </div>

        <div className="flex flex-col gap-3">
          {labels.map((label, i) => (
            <button
              key={`${q.id}-${i}`}
              type="button"
              disabled={answered}
              onClick={() => choose(i)}
              className={`p-4 rounded border text-left font-body text-body-md transition-colors duration-state-change ${optionClass(resultState(i === right, i === picked, answered))}`}
            >
              {label}
            </button>
          ))}
        </div>

        {answered && (
          <div role="status" className={`p-4 rounded border font-body text-body-sm flex flex-col gap-1 ${optionClass(picked === right ? "right" : "wrong")}`}>
            <span className="font-label text-label-md">{picked === right ? t("steps.final.ok") : t("steps.final.bad")}</span>
            <span>{pick(q.explanation)}</span>
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <span className="font-mono text-label-sm text-light-on-surface-variant">
            {t("steps.final.score", { n: score, total })}
          </span>
          {nextButton}
        </div>
      </div>
    ),
  });
}
