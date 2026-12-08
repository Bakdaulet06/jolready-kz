import type { ReactNode } from "react";
import type { L10n } from "../types.ts";
import { useT } from "../i18n/useT.ts";
import Verdict from "./ui/Verdict.tsx";
import Facts from "./ui/Facts.tsx";
import Button from "./LegacyButton.tsx";

type Props = {
  correct: boolean;
  explanation: L10n;
  rule: string;
  fine?: L10n;
  risk?: L10n;
  /** Extra content under the explanation, e.g. the correct order of cars. */
  children?: ReactNode;
  onRetry?: () => void;
  onNext?: () => void;
};

export default function FeedbackPanel({ correct, explanation, rule, fine, risk, children, onRetry, onNext }: Props) {
  const { t, pick } = useT();

  return (
    <div role="status">
      <Verdict ok={correct}>{correct ? t("feedback.correct") : t("feedback.wrong")}</Verdict>
      <p className="text-base leading-[1.6] mt-2.5">{pick(explanation)}</p>
      {children}
      <Facts rule={rule} fine={fine} risk={risk} />

      {(onRetry || onNext) && (
        <div className="grid grid-cols-2 gap-2 mt-[22px]">
          {onRetry && <Button onClick={onRetry}>{t("feedback.retry")}</Button>}
          {onNext && (
            <Button variant="line" onClick={onNext}>
              {t("feedback.next")}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
