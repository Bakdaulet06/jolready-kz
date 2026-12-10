import { useState } from "react";
import { useProgress } from "../ProgressContext.ts";
import { useT } from "../i18n/useT.ts";
import { almaty as content } from "../data/index.ts";
import { assessmentStage } from "../logic/evaluation.ts";
import Button from "../components/ui/Button.tsx";
import Icon from "../components/ui/Icon.tsx";

const SCALE = [1, 2, 3, 4, 5];

/** SUS usability survey (design tpl-almaty-survey): 10 standard items, 1–5, opens after the post-test. */
export default function AlmatyAssessSurvey() {
  const { t, pick } = useT();
  const { almaty, saveSus } = useProgress();
  const [answers, setAnswers] = useState<(number | null)[]>(() => content.sus.map(() => null));
  const [comment, setComment] = useState("");

  const left = answers.filter((a) => a === null).length;
  const submit = () => {
    if (left > 0) return;
    saveSus(answers as number[], comment);
  };

  if (assessmentStage(almaty) !== "done") {
    return (
      <div className="max-w-4xl w-full mx-auto px-4 md:px-8 py-7 flex flex-col items-start gap-3">
        <p className="font-body text-body-md text-light-on-surface-variant">{t("almaty.survey.locked")}</p>
        <Button to="/almaty/assess">{t("almaty.results.toAssess")}</Button>
      </div>
    );
  }

  if (almaty.sus) {
    return (
      <div className="max-w-4xl w-full mx-auto px-4 md:px-8 py-7">
        <section className="rounded border border-warning bg-warning-container p-6 flex flex-col items-center text-center gap-3">
          <Icon name="verified" size={36} className="text-on-warning-container" />
          <h1 className="font-headline text-headline-md text-on-warning-container">{t("almaty.survey.thanks")}</h1>
          <p className="font-mono text-title-md text-on-warning-container tabular-nums">{t("almaty.survey.score", { score: almaty.sus.score })}</p>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <Button variant="secondary" size="md" to="/almaty/assess">
              {t("almaty.survey.home")}
            </Button>
            <Button size="md" to="/almaty/assess/results">
              {t("almaty.survey.toResults")}
            </Button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="max-w-4xl w-full mx-auto px-4 md:px-8 py-7 flex flex-col gap-5">
      <header className="flex flex-col gap-0.5 pb-4 border-b border-light-outline-variant">
        <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">{t("almaty.survey.kicker")}</span>
        <h1 className="font-headline text-headline-lg text-light-on-surface">{t("almaty.survey.title")}</h1>
        <span className="font-body text-body-sm text-light-on-surface-variant">{t("almaty.survey.scale")}</span>
      </header>

      <section className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-5 py-3 flex flex-col">
        {content.sus.map((item, i) => (
          <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-1.5 border-b border-light-outline-variant last:border-b-0">
            <span className="font-body text-body-md text-light-on-surface flex-1 min-w-[14rem]">
              <span className="font-mono text-label-sm text-light-on-surface-variant mr-2">{i + 1}.</span>
              {pick(item.text)}
            </span>
            <div className="flex items-center gap-1" role="group" aria-label={pick(item.text)}>
              {SCALE.map((n) => {
                const on = answers[i] === n;
                return (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={on}
                    aria-label={t("almaty.survey.rate", { n })}
                    onClick={() => setAnswers((a) => a.map((v, j) => (j === i ? n : v)))}
                    className={`w-8 h-8 rounded border font-mono text-label-sm transition-colors duration-state-change ${
                      on
                        ? "border-warning bg-warning text-on-warning"
                        : "border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low"
                    }`}
                  >
                    {n}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </section>

      <label className="flex flex-col gap-1.5">
        <span className="font-label text-label-md text-light-on-surface">{t("almaty.survey.comment")}</span>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={3}
          maxLength={1000}
          placeholder={t("almaty.survey.placeholder")}
          className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-body text-body-md text-light-on-surface"
        />
      </label>

      <div className="flex flex-col gap-1.5">
        <button
          type="button"
          onClick={submit}
          disabled={left > 0}
          className="w-full py-3 rounded border border-warning bg-warning text-on-warning font-label text-label-lg flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Icon name="check" size={18} />
          {t("almaty.survey.submit")}
        </button>
        {left > 0 && <span className="font-body text-body-sm text-light-on-surface-variant text-center">{t("almaty.survey.left", { n: left })}</span>}
      </div>
    </div>
  );
}
