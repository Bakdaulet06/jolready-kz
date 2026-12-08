import type { ReactNode } from "react";
import { useT } from "../../i18n/useT.ts";
import { useFineText } from "./FineText.tsx";

type Props = {
  correct: boolean;
  /** Status line: "Верно! Вариант B", "Неверно — правильный ответ: Неверно". */
  title: string;
  /** Rule reference shown on the right ("п. 13.12 ПДД РК"). */
  rule?: string;
  fineId?: string;
  risk?: string;
  /** Explanation and anything else under the status line. */
  children?: ReactNode;
  size?: "md" | "sm";
};

const TONE = {
  ok: "border-success bg-success-container text-on-success-container",
  bad: "border-light-error bg-light-error-container text-light-on-error-container",
};

/** The design's answer box: green or red, status + rule/fine on top, explanation below, risk in a footer row. */
export default function Feedback({ correct, title, rule, fineId, risk, children, size = "md" }: Props) {
  const { t } = useT();
  const fine = useFineText()(fineId);
  return (
    <div role="status" className={`${size === "md" ? "p-5" : "p-4"} rounded border flex flex-col gap-2 ${correct ? TONE.ok : TONE.bad}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-label text-label-md">{title}</span>
        {(rule || fine) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-label-sm">
            {rule && <span>{rule}</span>}
            {fine && <span>{t("feedbackBox.fine", { text: fine })}</span>}
          </div>
        )}
      </div>
      {children && <div className={`font-body ${size === "md" ? "text-body-md" : "text-body-sm"} flex flex-col gap-2`}>{children}</div>}
      {risk && (
        <div className="pt-2 border-t border-current/20 font-body text-body-sm">{t("feedbackBox.risk", { text: risk })}</div>
      )}
    </div>
  );
}
