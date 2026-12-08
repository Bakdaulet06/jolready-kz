import { useMemo, useState } from "react";
import type { SignMatchStep as Step } from "../../../types.ts";
import { useT } from "../../../i18n/useT.ts";
import { reference } from "../../../data/index.ts";
import { checkSignMatch } from "../../../logic/checkAnswer.ts";
import { shuffleStable } from "../../../logic/shuffle.ts";
import SignImage from "../../ref/SignImage.tsx";
import Feedback from "../../ui/Feedback.tsx";
import { NextButton, StageTitle, type StepProps } from "./common.tsx";
import { optionClass } from "./options.ts";

type Note = { ok: boolean; text: string } | null;

/**
 * Знак → значение (design tpl-l223): tap a sign, then its meaning. A wrong pair is allowed and
 * counted; the step is right only when every pair was found without a wrong tap.
 */
export default function SignMatchStep({ step, frame, answer, onNext }: StepProps<Step>) {
  const { t, pick } = useT();
  const [selected, setSelected] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [wrongTaps, setWrongTaps] = useState(0);
  const [note, setNote] = useState<Note>(null);
  const meanings = useMemo(() => shuffleStable(step.pairs, step.id), [step]);
  const total = step.pairs.length;
  const finished = matched.length === total;
  const signOf = (id: string) => reference.signs.find((s) => s.id === id);

  const pickMeaning = (signId: string) => {
    if (finished || matched.includes(signId)) return;
    if (!selected) {
      setNote({ ok: false, text: t("steps.match.pickSignFirst") });
      return;
    }
    if (selected !== signId) {
      setWrongTaps((n) => n + 1);
      setNote({ ok: false, text: t("steps.match.wrong") });
      return;
    }
    const next = [...matched, signId];
    setMatched(next);
    setSelected(null);
    if (next.length === total) {
      setNote(null);
      answer(checkSignMatch(wrongTaps));
    } else {
      setNote({ ok: true, text: t("steps.match.pairOk") });
    }
  };

  const signState = (id: string) => (matched.includes(id) ? "right" : selected === id ? "selected" : "idle");

  return frame({
    action: <NextButton enabled={finished} onClick={onNext} label={t("steps.next")} />,
    meta: t("steps.match.meta", { n: matched.length, total }),
    children: (
      <div className="flex flex-col gap-6">
        <StageTitle kicker={t("steps.match.kicker")}>{t("steps.match.title")}</StageTitle>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col gap-3">
            {step.pairs.map((pair) => {
              const sign = signOf(pair.signId);
              const done = matched.includes(pair.signId);
              return (
                <button
                  key={pair.signId}
                  type="button"
                  disabled={done || finished}
                  aria-pressed={selected === pair.signId}
                  onClick={() => {
                    setSelected(pair.signId);
                    setNote(null);
                  }}
                  className={`p-4 rounded border flex items-center gap-4 text-left transition-colors duration-state-change ${optionClass(signState(pair.signId))}`}
                >
                  {sign && <SignImage sign={sign} />}
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-label-sm opacity-70 shrink-0">{sign?.number}</span>
                    <span className="font-label text-label-md">{pick(pair.label ?? sign?.name)}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-col gap-3">
            {meanings.map((pair) => {
              const done = matched.includes(pair.signId);
              return (
                <button
                  key={pair.signId}
                  type="button"
                  disabled={done || finished}
                  onClick={() => pickMeaning(pair.signId)}
                  className={`p-4 rounded border text-left font-body text-body-md transition-colors duration-state-change ${
                    done
                      ? optionClass("right")
                      : "border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container-lowest text-light-on-surface"
                  }`}
                >
                  {pick(pair.meaning)}
                </button>
              );
            })}
          </div>
        </div>

        {note && (
          <div role="status" className={`p-4 rounded border font-body text-body-sm ${optionClass(note.ok ? "right" : "wrong")}`}>
            {note.text}
          </div>
        )}
        {finished && (
          <Feedback
            correct={wrongTaps === 0}
            title={wrongTaps === 0 ? t("steps.match.allOk") : t("steps.match.allWithErrors", { n: wrongTaps })}
          />
        )}
        <div className="flex justify-end pt-2">
          <NextButton enabled={finished} onClick={onNext} label={t("steps.next")} />
        </div>
      </div>
    ),
  });
}
