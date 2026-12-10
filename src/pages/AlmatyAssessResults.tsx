import { useProgress } from "../ProgressContext.ts";
import { useT } from "../i18n/useT.ts";
import { compare, exportFileName, exportRecord, toCsv } from "../logic/evaluation.ts";
import { formatSeconds } from "../logic/trainer.ts";
import Button from "../components/ui/Button.tsx";
import Icon from "../components/ui/Icon.tsx";

/** Saves text as a file through a temporary link (no dependency, works offline). */
function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const CHIP = "px-2.5 py-0.5 rounded border font-mono text-label-md tabular-nums whitespace-nowrap";
/** Change chip: better = green, worse = red, no change = neutral. */
const changeTone = (better: boolean | null) =>
  better === null
    ? "border-light-outline-variant bg-light-surface-container-low text-light-on-surface"
    : better
      ? "border-success bg-success-container text-on-success-container"
      : "border-light-error bg-light-error-container text-light-on-error-container";

/** Before / after (design tpl-almaty-beforeafter), with JSON and CSV export for the final report. */
export default function AlmatyAssessResults() {
  const { t } = useT();
  const { almaty } = useProgress();
  const { pre, post } = almaty.assessments;

  if (!pre || pre.answers.length === 0) {
    return (
      <div className="max-w-4xl w-full mx-auto px-4 md:px-8 py-7 flex flex-col items-start gap-3">
        <h1 className="font-headline text-headline-md text-light-on-surface">{t("almaty.results.none")}</h1>
        <p className="font-body text-body-md text-light-on-surface-variant">{t("almaty.results.noneText")}</p>
        <Button to="/almaty/assess">{t("almaty.results.toAssess")}</Button>
      </div>
    );
  }

  const c = compare(pre, post?.finishedAt !== undefined ? post : undefined);
  const hasPost = c.post !== undefined;
  const percent = (v: number | null) => (v === null ? "—" : `${v}%`);
  const sec = (ms: number | null | undefined) => (ms === null || ms === undefined ? "—" : t("almaty.results.sec", { s: formatSeconds(ms) }));

  const scoreDelta = c.scoreBefore !== null && c.scoreAfter !== null ? c.scoreAfter - c.scoreBefore : null;
  const rBefore = c.pre?.avgReactionAll ?? null;
  const rAfter = c.post?.avgReactionAll ?? null;
  const reactionDelta = rBefore !== null && rAfter !== null ? rAfter - rBefore : null;
  const signed = (n: number, text: string) => `${n > 0 ? "+" : n < 0 ? "−" : "±"}${text}`;

  const exportJson = () => {
    const now = Date.now();
    download(exportFileName(almaty, "json", now), JSON.stringify(exportRecord(almaty, now), null, 2), "application/json");
  };
  const exportCsv = () => download(exportFileName(almaty, "csv", Date.now()), toCsv(almaty), "text/csv;charset=utf-8");

  return (
    <div className="max-w-5xl w-full mx-auto px-4 md:px-8 py-7 flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-light-outline-variant">
        <div className="flex flex-col gap-0.5">
          <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">{t("almaty.results.kicker")}</span>
          <h1 className="font-headline text-headline-lg text-light-on-surface">{t("almaty.results.title")}</h1>
        </div>
        <div className="flex items-center gap-2">
          {[
            { icon: "download", label: t("almaty.results.exportCsv"), onClick: exportCsv },
            { icon: "data_object", label: t("almaty.results.exportJson"), onClick: exportJson },
          ].map((b) => (
            <button
              key={b.icon}
              type="button"
              onClick={b.onClick}
              className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low font-label text-label-sm text-light-on-surface flex items-center gap-1.5"
            >
              <Icon name={b.icon} size={16} />
              <span>{b.label}</span>
            </button>
          ))}
        </div>
      </header>

      {!hasPost && (
        <p className="rounded border border-warning bg-warning-container p-3 font-body text-body-md text-on-warning-container">{t("almaty.results.noPost")}</p>
      )}

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col gap-3">
          <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">{t("almaty.results.accuracy")}</span>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-headline-md text-light-on-surface-variant tabular-nums">{t("almaty.results.before", { v: percent(c.scoreBefore) })}</span>
            {hasPost && (
              <>
                <Icon name="arrow_forward" size={24} className="text-light-on-surface-variant" />
                <span className="font-mono text-headline-md text-light-on-surface tabular-nums">{t("almaty.results.after", { v: percent(c.scoreAfter) })}</span>
                {scoreDelta !== null && (
                  <span className={`${CHIP} ${changeTone(scoreDelta === 0 ? null : scoreDelta > 0)}`}>{signed(scoreDelta, `${Math.abs(scoreDelta)}%`)}</span>
                )}
              </>
            )}
          </div>
          <span className="font-body text-body-sm text-light-on-surface-variant">{t("almaty.dataNote")}</span>
        </div>

        <div className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col gap-3">
          <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">{t("almaty.results.reaction")}</span>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-title-lg text-light-on-surface-variant tabular-nums whitespace-nowrap">{t("almaty.results.before", { v: sec(rBefore) })}</span>
            {hasPost && (
              <>
                <Icon name="arrow_forward" size={20} className="text-light-on-surface-variant shrink-0" />
                <span className="font-mono text-headline-md text-light-on-surface tabular-nums whitespace-nowrap">{t("almaty.results.after", { v: sec(rAfter) })}</span>
                {reactionDelta !== null && (
                  // Faster is better.
                  <span className={`${CHIP} ${changeTone(reactionDelta === 0 ? null : reactionDelta < 0)}`}>
                    {signed(reactionDelta, t("almaty.results.sec", { s: formatSeconds(Math.abs(reactionDelta)) }))}
                  </span>
                )}
              </>
            )}
          </div>
          <span className="font-body text-body-sm text-light-on-surface-variant">
            {t("almaty.results.reactionCorrect", { before: sec(c.pre?.avgReactionCorrect), after: hasPost ? sec(c.post?.avgReactionCorrect) : "—" })}
          </span>
          <span className="font-body text-body-sm text-light-on-surface-variant">{t("almaty.dataNote")}</span>
        </div>
      </section>

      <section className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant pb-3">
          <h2 className="font-headline text-title-md text-light-on-surface">{t("almaty.results.categories")}</h2>
          <div className="flex items-center gap-4 font-label text-label-sm">
            <span className="flex items-center gap-1.5 text-light-on-surface-variant">
              <span className="w-3 h-2 rounded-sm bg-light-surface-container-highest inline-block" />
              <span>{t("almaty.results.legendBefore")}</span>
            </span>
            <span className="flex items-center gap-1.5 text-light-on-surface">
              <span className="w-3 h-2 rounded-sm bg-warning inline-block" />
              <span>{t("almaty.results.legendAfter")}</span>
            </span>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {c.categories.map((x) => (
            <div key={x.category} className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-md text-light-on-surface">{t(`almaty.category.${x.category}`)}</span>
                <span className="font-mono text-label-sm text-light-on-surface tabular-nums">
                  {percent(x.before)}
                  {hasPost && ` → ${percent(x.after)}`}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <div
                  className="w-full h-2 rounded-full bg-light-surface-container-low overflow-hidden"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={x.before ?? 0}
                  aria-label={`${t(`almaty.category.${x.category}`)} · ${t("almaty.results.legendBefore")}`}
                >
                  <div className="h-full rounded-full bg-light-surface-container-highest" style={{ width: `${x.before ?? 0}%` }} />
                </div>
                {hasPost && (
                  <div
                    className="w-full h-2.5 rounded-full bg-light-surface-container-low overflow-hidden"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={x.after ?? 0}
                    aria-label={`${t(`almaty.category.${x.category}`)} · ${t("almaty.results.legendAfter")}`}
                  >
                    <div className="h-full rounded-full bg-warning" style={{ width: `${x.after ?? 0}%` }} />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
        <span className="font-body text-body-sm text-light-on-surface-variant">{t("almaty.dataNote")}</span>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="secondary" size="md" to="/almaty/train">
          <Icon name="replay" size={18} />
          {t("almaty.results.again")}
        </Button>
        {hasPost &&
          (almaty.sus ? (
            <span className="font-label text-label-md text-light-on-surface">{t("almaty.results.surveyDone", { score: almaty.sus.score })}</span>
          ) : (
            <Button to="/almaty/assess/survey" size="md" className="!bg-warning !text-on-warning !border-warning">
              <Icon name="rate_review" size={18} />
              {t("almaty.results.survey")}
            </Button>
          ))}
      </div>
    </div>
  );
}
