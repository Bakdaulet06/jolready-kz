import type { ReactNode } from "react";
import type { L10n } from "../types.ts";
import { useT } from "../i18n/useT.ts";

type Props = {
  correct: boolean;
  explanation: L10n;
  rule: string;
  fine?: L10n;
  risk?: L10n;
  /** Extra content under the title, e.g. the correct order of cars. */
  children?: ReactNode;
  onRetry?: () => void;
  onNext?: () => void;
};

export default function FeedbackPanel({ correct, explanation, rule, fine, risk, children, onRetry, onNext }: Props) {
  const { t, pick } = useT();
  const tone = correct ? "border-ok bg-ok/10" : "border-bad bg-bad/10";

  return (
    <div role="status" className={`rounded-2xl border-2 p-4 sm:p-5 ${tone}`}>
      <p className={`text-xl font-bold mb-2 ${correct ? "text-ok" : "text-bad"}`}>
        {correct ? `✓ ${t("feedback.correct")}` : `✗ ${t("feedback.wrong")}`}
      </p>
      {children}
      <p className="mb-3">{pick(explanation)}</p>

      <dl className="grid gap-2 text-sm">
        <div className="rounded-xl bg-white/70 px-3 py-2">
          <dt className="font-semibold opacity-70">{t("feedback.rule")}</dt>
          <dd>{rule}</dd>
        </div>
        {fine && (
          <div className="rounded-xl bg-white/70 px-3 py-2">
            <dt className="font-semibold opacity-70">{t("feedback.fine")}</dt>
            <dd>{pick(fine)}</dd>
          </div>
        )}
        {risk && (
          <div className="rounded-xl bg-white/70 px-3 py-2">
            <dt className="font-semibold opacity-70">{t("feedback.risk")}</dt>
            <dd>{pick(risk)}</dd>
          </div>
        )}
      </dl>

      {(onRetry || onNext) && (
        <div className="mt-4 flex flex-wrap gap-2">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="min-h-11 px-4 rounded-xl border-2 border-asphalt font-semibold hover:bg-asphalt hover:text-white"
            >
              {t("feedback.retry")}
            </button>
          )}
          {onNext && (
            <button type="button" onClick={onNext} className="min-h-11 px-4 rounded-xl bg-asphalt text-white font-semibold hover:opacity-90">
              {t("feedback.next")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
