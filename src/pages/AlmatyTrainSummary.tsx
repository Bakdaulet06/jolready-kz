import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useProgress } from "../ProgressContext.ts";
import { useT } from "../i18n/useT.ts";
import { almaty as content, almatyScenarioById, hotspotById, reference } from "../data/index.ts";
import { buildSession, formatSeconds, newSessionId, summarize } from "../logic/trainer.ts";
import Button from "../components/ui/Button.tsx";
import Icon from "../components/ui/Icon.tsx";

/** Session summary (design tpl-almaty-summary): score, reaction time, per category, mistakes. */
export default function AlmatyTrainSummary() {
  const { t, pick } = useT();
  const navigate = useNavigate();
  const { almaty, attempts, startSession, finishSession } = useProgress();
  // The session shown is the latest one when the page opens; «Повторить ошибки» adds a newer one,
  // which this page must leave alone.
  const [shownId] = useState(() => almaty.sessions[almaty.sessions.length - 1]?.id);
  const session = almaty.sessions.find((s) => s.id === shownId);

  // Opening the summary ends the session (also when left early with «К итогу»).
  const open = !!session && session.finishedAt === undefined;
  useEffect(() => {
    if (open && shownId) finishSession(shownId);
  }, [open, shownId, finishSession]);

  const retryMistakes = () => {
    if (!session) return;
    const retry = buildSession({
      scenarios: content.scenarios,
      hotspots: content.hotspots,
      set: { kind: "mistakes", fromSession: session.id },
      count: 0,
      timer: session.timer,
      attempts,
      sessions: almaty.sessions,
      id: newSessionId(),
    });
    if (!retry.scenarioIds.length) return;
    startSession(retry);
    navigate("/almaty/train/run");
  };

  if (!session || session.answers.length === 0) {
    return (
      <div className="max-w-4xl w-full mx-auto px-4 md:px-8 py-7 flex flex-col items-start gap-3">
        <h1 className="font-headline text-headline-md text-light-on-surface">{t("almaty.summary.none")}</h1>
        <p className="font-body text-body-md text-light-on-surface-variant">{t("almaty.summary.noneText")}</p>
        <Button to="/almaty/train">{t("almaty.summary.again")}</Button>
      </div>
    );
  }

  const summary = summarize(session);
  const seconds = (ms: number | null) => (ms === null ? "—" : t("almaty.summary.seconds", { s: formatSeconds(ms) }));

  return (
    <div className="max-w-4xl w-full mx-auto px-4 md:px-8 py-7 flex flex-col gap-5">
      <header className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">{t("almaty.summary.kicker")}</span>
          <h1 className="font-headline text-display-lg text-light-on-surface tabular-nums">
            {t("almaty.summary.score", { correct: summary.correct, total: summary.total })}
          </h1>
        </div>
        <div className="px-4 py-3 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col">
          <span className="font-label text-label-sm text-light-on-surface-variant">{t("almaty.summary.avg")}</span>
          <span className="font-mono text-headline-md text-light-on-surface tabular-nums">{seconds(summary.avgReactionAll)}</span>
          <span className="font-body text-body-sm text-light-on-surface-variant">
            {t("almaty.summary.avgCorrect", { s: summary.avgReactionCorrect === null ? "—" : formatSeconds(summary.avgReactionCorrect) })}
          </span>
        </div>
      </header>

      <section className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col gap-3">
        <h2 className="font-headline text-title-md text-light-on-surface">{t("almaty.summary.categories")}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {summary.categories.map((c) => (
            <div key={c.category} className="flex flex-col gap-1">
              <div className="flex justify-between gap-2 font-label text-label-sm text-light-on-surface">
                <span>{t(`almaty.category.${c.category}`)}</span>
                <span className="font-mono tabular-nums">{c.pct}%</span>
              </div>
              <div
                className="w-full h-2.5 rounded-full bg-light-surface-container-low overflow-hidden"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={c.pct}
                aria-label={t(`almaty.category.${c.category}`)}
              >
                <div className="h-full rounded-full bg-warning" style={{ width: `${c.pct}%` }} />
              </div>
            </div>
          ))}
        </div>
        <span className="font-body text-body-sm text-light-on-surface-variant pt-2 border-t border-light-outline-variant">{t("almaty.dataNote")}</span>
      </section>

      <section className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-headline text-title-md text-light-on-surface">{t("almaty.summary.mistakes", { n: summary.mistakes.length })}</h2>
          {summary.mistakes.length > 0 && (
            <button
              type="button"
              onClick={retryMistakes}
              className="px-3.5 py-1.5 rounded bg-warning-container border border-warning font-label text-label-sm text-on-warning-container"
            >
              {t("almaty.summary.retry")}
            </button>
          )}
        </div>
        {summary.mistakes.length === 0 ? (
          <p className="font-body text-body-md text-light-on-surface-variant">{t("almaty.summary.noMistakes")}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {summary.mistakes.map(({ n, answer }) => {
              const scenario = almatyScenarioById(answer.scenarioId);
              const place = pick(scenario?.place) || pick(hotspotById(scenario?.hotspotId)?.name);
              const title = [place, t(`almaty.category.${answer.category}`)].filter(Boolean).join(" · ");
              const rule = reference.rules.find((r) => r.id === scenario?.ruleId);
              return (
                <li
                  key={n}
                  className="p-3 rounded border border-light-error bg-light-error-container text-light-on-error-container flex flex-wrap items-center justify-between gap-3"
                >
                  <span className="font-label text-label-md">
                    {t("almaty.summary.mistakeRow", { n, title })}
                    {answer.timedOut && <> · {t("almaty.summary.timedOut")}</>}
                  </span>
                  {rule && <span className="font-mono text-label-sm">{t("ref.rulePoint", { n: rule.number })}</span>}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="secondary" size="md" to="/almaty">
          {t("almaty.summary.home")}
        </Button>
        <button
          type="button"
          onClick={() => navigate("/almaty/train")}
          className="px-5 py-2.5 rounded bg-warning text-on-warning font-label text-label-md flex items-center gap-1.5"
        >
          <Icon name="replay" size={18} />
          <span>{t("almaty.summary.again")}</span>
        </button>
      </div>
    </div>
  );
}
